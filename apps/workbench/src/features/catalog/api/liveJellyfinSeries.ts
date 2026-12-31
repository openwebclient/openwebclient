import type { createJellyfinBackendAdapter } from '@openwebclient/backend-jellyfin';
import type { MediaItem } from '@openwebclient/data-types/media';
import type { WorkbenchSampleItem, WorkbenchSeriesDetailsPayload } from '../../../shared/index.ts';
import {
  buildFallbackSeriesItem,
  pickFeaturedEpisode,
  resolveSeriesSeasonsAndEpisodes,
} from './liveJellyfinEpisodes.ts';
import {
  buildFallbackStreamUrl,
  readOptStr,
  toWorkbenchItem,
} from './liveJellyfinMapper.ts';

type JellyfinAdapter = ReturnType<typeof createJellyfinBackendAdapter>;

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

    const [rawSeries, rawSeasons, rawAllEpisodes] = await Promise.all([
      deps.adapter.catalog.getItemDetails(seriesId).catch(() => null),
      deps.adapter.catalog.getSeasons(seriesId).catch(() => []),
      deps.adapter.catalog.getEpisodes(seriesId).catch(() => []),
    ]);
    if (!rawSeries && rawSeasons.length === 0 && rawAllEpisodes.length === 0) return null;

    const { seasons, episodes: flatEpisodes } = await resolveSeriesSeasonsAndEpisodes({
      adapter: deps.adapter,
      seriesId,
      rawSeasons,
      rawAllEpisodes,
      cleanOrigin: deps.cleanOrigin,
      accessToken: deps.accessToken,
    });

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
