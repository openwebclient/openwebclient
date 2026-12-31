import type { createJellyfinBackendAdapter } from '@openwebclient/backend-jellyfin';
import type { MediaItem } from '@openwebclient/data-types/media';
import type { WorkbenchSampleItem, WorkbenchSeriesDetailsPayload } from '../../../shared/index.ts';
import {
  buildFallbackStreamUrl,
  formatDurationLabel,
  readOptBool,
  readOptNum,
  readOptStr,
  resolveStreamFormat,
  toWorkbenchItem,
} from './liveJellyfinMapper.ts';

type JellyfinAdapter = ReturnType<typeof createJellyfinBackendAdapter>;

const buildFallbackSeriesItem = (seriesId: string, origin: string, accessToken: string | null): WorkbenchSampleItem => ({
  id: seriesId,
  title: 'Series',
  kind: 'Series',
  category: 'scifi',
  rating: 'NR',
  year: new Date().getFullYear(),
  durationSec: 0,
  durationLabel: '—',
  streamUrl: buildFallbackStreamUrl(origin, seriesId, accessToken),
  streamFormat: 'hls',
  synopsis: 'Streamed live from your connected Jellyfin server.',
});

const pickFeaturedEpisode = (
  eps: WorkbenchSeriesDetailsPayload['episodes'],
  nextUpFeed: ReadonlyArray<MediaItem>,
  seriesId: string,
  preferredEpisodeId?: string,
): WorkbenchSeriesDetailsPayload['featuredEpisode'] => {
  if (eps.length === 0) return null;
  if (preferredEpisodeId) {
    const direct = eps.find((e) => e.id === preferredEpisodeId);
    if (direct) return direct;
  }

  const nextUpMatch = nextUpFeed.find((n) => n.seriesId === seriesId);
  if (nextUpMatch) {
    const matched = eps.find((e) => e.id === nextUpMatch.id);
    if (matched) return matched;
  }
  return eps.find((e) => !e.watched) ?? eps[0] ?? null;
};

/** Creates cached series details (`seasons`, `episodes`, `featuredEpisode`) and `resolveNextEpisode` loaders. */
export const createLiveJellyfinSeriesLoader = (deps: {
  readonly adapter: JellyfinAdapter;
  readonly cleanOrigin: string;
  readonly accessToken: string | null;
  readonly nextUpFeed: ReadonlyArray<MediaItem>;
}) => {
  const seriesCache = new Map<string, WorkbenchSeriesDetailsPayload>();

  const loadSeriesDetails = async (seriesId: string, preferredEpisodeId?: string): Promise<WorkbenchSeriesDetailsPayload | null> => {
    const cached = seriesCache.get(seriesId);
    if (cached) return { ...cached, featuredEpisode: pickFeaturedEpisode(cached.episodes, deps.nextUpFeed, seriesId, preferredEpisodeId) };

    const [rawSeries, rawSeasons] = await Promise.all([
      deps.adapter.catalog.getItemDetails(seriesId).catch(() => null),
      deps.adapter.catalog.getSeasons(seriesId).catch(() => []),
    ]);
    if (!rawSeries && rawSeasons.length === 0) return null;

    const seasons = rawSeasons.map((s, idx: number) => ({ id: s.id, title: s.title || `Season ${readOptNum(s, 'seasonNumber') ?? idx + 1}` }));
    const seasonEpisodes = await Promise.all(
      rawSeasons.map(async (s, idx: number) => {
        const eps = await deps.adapter.catalog.getEpisodes(seriesId, s.id).catch(() => []);
        const fallbackSeasonNum = readOptNum(s, 'seasonNumber') ?? idx + 1;

        return eps.map((ep, epIdx: number) => {
          const epRaw: Record<string, unknown> = ep;
          const watched = readOptBool(epRaw, 'watched');
          const progressPct = readOptNum(epRaw, 'progressPct');
          const epSeasonNum: number = readOptNum(epRaw, 'seasonNumber') ?? fallbackSeasonNum;

          return {
            id: ep.id,
            title: ep.title,
            seasonId: readOptStr(epRaw, 'seasonId') ?? s.id,
            seasonNumber: epSeasonNum,
            episodeNumber: readOptNum(epRaw, 'episodeNumber') ?? epIdx + 1,
            durationLabel: formatDurationLabel(ep.durationSec ?? 0, false),
            durationSec: ep.durationSec ?? 0,
            streamUrl: ep.streamUrl || buildFallbackStreamUrl(deps.cleanOrigin, ep.id, deps.accessToken),
            streamFormat: resolveStreamFormat(ep.streamUrl || '.m3u8'),
            ...(ep.posterUrl ? { posterUrl: ep.posterUrl } : {}),
            ...(ep.synopsis ? { synopsis: ep.synopsis } : {}),
            ...(watched !== undefined ? { watched } : {}),
            ...(progressPct !== undefined ? { progressPct } : {}),
          };
        });
      }),
    );

    const flatEpisodes = seasonEpisodes.flat();
    const seriesItem = rawSeries ? toWorkbenchItem(rawSeries, deps.cleanOrigin, deps.accessToken) : buildFallbackSeriesItem(seriesId, deps.cleanOrigin, deps.accessToken);
    const payload: WorkbenchSeriesDetailsPayload = {
      seriesItem,
      seasons,
      episodes: flatEpisodes,
      featuredEpisode: pickFeaturedEpisode(flatEpisodes, deps.nextUpFeed, seriesId, preferredEpisodeId),
    };
    seriesCache.set(seriesId, payload);
    return payload;
  };

  const resolveNextEpisode = async (item: WorkbenchSampleItem): Promise<WorkbenchSampleItem | null> => {
    if (!item.seriesId) return null;

    const details = await loadSeriesDetails(item.seriesId);
    const idx = details ? details.episodes.findIndex((e) => e.id === item.id) : -1;
    const nextEp = details && idx >= 0 ? details.episodes[idx + 1] : null;
    if (!details || !nextEp) return null;

    const nextRaw: Record<string, unknown> = nextEp;
    const nextPoster = readOptStr(nextRaw, 'posterUrl');
    const nextSynopsis = readOptStr(nextRaw, 'synopsis');

    return {
      ...details.seriesItem,
      id: nextEp.id,
      title: `${details.seriesItem.title} — ${nextEp.title}`,
      kind: 'Episode',
      seriesId: item.seriesId,
      seriesName: details.seriesItem.title,
      ...(nextEp.seasonId ? { seasonId: nextEp.seasonId } : {}),
      ...(typeof nextEp.seasonNumber === 'number' ? { seasonNumber: nextEp.seasonNumber } : {}),
      ...(typeof nextEp.episodeNumber === 'number' ? { episodeNumber: nextEp.episodeNumber } : {}),
      durationSec: nextEp.durationSec ?? details.seriesItem.durationSec,
      durationLabel: nextEp.durationLabel ?? details.seriesItem.durationLabel,
      streamUrl: nextEp.streamUrl || buildFallbackStreamUrl(deps.cleanOrigin, nextEp.id, deps.accessToken),
      streamFormat: nextEp.streamFormat ?? 'hls',
      ...(nextPoster ? { posterUrl: nextPoster } : {}),
      ...(nextSynopsis ? { synopsis: nextSynopsis } : {}),
    };
  };

  return { loadSeriesDetails, resolveNextEpisode };
};
