import type { createJellyfinBackendAdapter } from '@openwebclient/backend-jellyfin';
import type { MediaItem } from '@openwebclient/data-types/media';
import type { WorkbenchSampleItem, WorkbenchSeriesDetailsPayload } from '../../../shared/index.ts';
import {
  DEFAULT_FALLBACK_SERIES_METADATA,
  DEFAULT_JELLYFIN_EPISODE_FALLBACKS,
} from './constants/index.ts';
import {
  buildFallbackStreamUrl,
  formatDurationLabel,
  readOptBool,
  readOptNum,
  readOptStr,
  resolveStreamFormat,
} from './liveJellyfinMapper.ts';

type JellyfinAdapter = ReturnType<typeof createJellyfinBackendAdapter>;

/** Fallback series item returned when a series metadata lookup yields no record. */
export const buildFallbackSeriesItem = (
  seriesId: string,
  origin: string,
  accessToken: string | null,
): WorkbenchSampleItem => ({
  id: seriesId,
  title: DEFAULT_FALLBACK_SERIES_METADATA.title,
  kind: DEFAULT_FALLBACK_SERIES_METADATA.kind,
  category: DEFAULT_FALLBACK_SERIES_METADATA.category,
  rating: DEFAULT_FALLBACK_SERIES_METADATA.rating,
  year: new Date().getFullYear(),
  durationSec: DEFAULT_FALLBACK_SERIES_METADATA.durationSec,
  durationLabel: DEFAULT_FALLBACK_SERIES_METADATA.durationLabel,
  streamUrl: buildFallbackStreamUrl(origin, seriesId, accessToken),
  streamFormat: DEFAULT_FALLBACK_SERIES_METADATA.streamFormat,
  synopsis: DEFAULT_FALLBACK_SERIES_METADATA.synopsis,
});

/** Picks the best featured/next-up episode from a series episode list. */
export const pickFeaturedEpisode = (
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

const mapEpisodeRecord = (
  ep: MediaItem,
  epIdx: number,
  fallbackSeasonId: string,
  fallbackSeasonNum: number,
  cleanOrigin: string,
  accessToken: string | null,
) => {
  const epRaw: Record<string, unknown> = ep;
  const watched = readOptBool(epRaw, 'watched');
  const progressPct = readOptNum(epRaw, 'progressPct');
  const epSeasonNum: number = readOptNum(epRaw, 'seasonNumber') ?? fallbackSeasonNum;

  return {
    id: ep.id,
    title: ep.title,
    seasonId: readOptStr(epRaw, 'seasonId') ?? fallbackSeasonId,
    seasonNumber: epSeasonNum,
    episodeNumber: readOptNum(epRaw, 'episodeNumber') ?? epIdx + 1,
    durationLabel: formatDurationLabel(ep.durationSec ?? 0, false),
    durationSec: ep.durationSec ?? 0,
    streamUrl: ep.streamUrl || buildFallbackStreamUrl(cleanOrigin, ep.id, accessToken),
    streamFormat: resolveStreamFormat(ep.streamUrl || DEFAULT_JELLYFIN_EPISODE_FALLBACKS.streamUrlExtension),
    ...(ep.posterUrl ? { posterUrl: ep.posterUrl } : {}),
    ...(ep.synopsis ? { synopsis: ep.synopsis } : {}),
    ...(watched !== undefined ? { watched } : {}),
    ...(progressPct !== undefined ? { progressPct } : {}),
  };
};

/** Resolves sorted `seasons` and `episodes` for a series, falling back to per-season fetches if needed. */
export const resolveSeriesSeasonsAndEpisodes = async (input: {
  adapter: JellyfinAdapter;
  seriesId: string;
  rawSeasons: ReadonlyArray<MediaItem>;
  rawAllEpisodes: ReadonlyArray<MediaItem>;
  cleanOrigin: string;
  accessToken: string | null;
}): Promise<{
  seasons: WorkbenchSeriesDetailsPayload['seasons'];
  episodes: WorkbenchSeriesDetailsPayload['episodes'];
}> => {
  const seasonsMap = new Map<string, { id: string; title: string; seasonNumber: number }>();
  const seasonIdByNumber = new Map<number, string>();

  input.rawSeasons.forEach((s, idx) => {
    const seasonNumber = readOptNum(s, 'seasonNumber') ?? idx + 1;
    const title = s.title || `${DEFAULT_JELLYFIN_EPISODE_FALLBACKS.seasonTitlePrefix} ${seasonNumber}`;
    seasonsMap.set(s.id, { id: s.id, title, seasonNumber });
    if (!seasonIdByNumber.has(seasonNumber)) seasonIdByNumber.set(seasonNumber, s.id);
  });

  const seasonCounters = new Map<number, number>();
  let flatEpisodes = input.rawAllEpisodes.map((ep) => {
    const epRaw: Record<string, unknown> = ep;
    const epSeasonNum = readOptNum(epRaw, 'seasonNumber') ?? DEFAULT_JELLYFIN_EPISODE_FALLBACKS.defaultSeasonNumber;
    const seqIdx = seasonCounters.get(epSeasonNum) ?? 0;
    seasonCounters.set(epSeasonNum, seqIdx + 1);

    const resolvedSeasonId = readOptStr(epRaw, 'seasonId')
      || seasonIdByNumber.get(epSeasonNum)
      || `${DEFAULT_JELLYFIN_EPISODE_FALLBACKS.seasonIdPrefix}${epSeasonNum}`;
    if (!seasonsMap.has(resolvedSeasonId)) {
      seasonsMap.set(resolvedSeasonId, {
        id: resolvedSeasonId,
        title: `${DEFAULT_JELLYFIN_EPISODE_FALLBACKS.seasonTitlePrefix} ${epSeasonNum}`,
        seasonNumber: epSeasonNum,
      });
    }
    return mapEpisodeRecord(ep, seqIdx, resolvedSeasonId, epSeasonNum, input.cleanOrigin, input.accessToken);
  });

  if (flatEpisodes.length === 0 && input.rawSeasons.length > 0) {
    const seasonEpisodes = await Promise.all(
      input.rawSeasons.map(async (s, idx: number) => {
        const eps = await input.adapter.catalog.getEpisodes(input.seriesId, s.id).catch(() => []);
        const fallbackSeasonNum = readOptNum(s, 'seasonNumber') ?? idx + 1;
        return eps.map((ep, epIdx: number) => mapEpisodeRecord(ep, epIdx, s.id, fallbackSeasonNum, input.cleanOrigin, input.accessToken));
      }),
    );
    flatEpisodes = seasonEpisodes.flat();
  }

  flatEpisodes.sort((a, b) => (a.seasonNumber - b.seasonNumber) || (a.episodeNumber - b.episodeNumber));
  const seasons = Array.from(seasonsMap.values())
    .sort((a, b) => a.seasonNumber - b.seasonNumber)
    .map(({ id, title }) => ({ id, title }));
  return { seasons, episodes: flatEpisodes };
};
