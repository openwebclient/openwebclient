import type {
  VodEpisodeSummary,
  VodLibraryExtension,
  VodMediaSegment,
  VodPlayState,
  VodSeasonSummary,
  VodSeriesSummary,
  VodTrickplaySheet,
} from '@openwebclient/backend-contract/l1';
import type { JsonHttpRequest, PlaybackInfoResult } from '@openwebclient/data-types/backend';
import type { MediaItem } from '@openwebclient/data-types/media';
import { readNum, readStr } from './l1Helpers.ts';

interface RawTrickplayResponse {
  readonly interval_ms?: number;
  readonly width?: number;
  readonly height?: number;
  readonly columns?: number;
  readonly rows?: number;
  readonly sprite_urls?: ReadonlyArray<string>;
}

/** Dependencies required to expose `VodLibraryExtension` over OTT catalog, playback, and userData slices. */
export interface CreateStreamingOttVodLibraryDeps {
  readonly request: JsonHttpRequest;
  readonly catalog: {
    getItemDetails(itemId: string): Promise<MediaItem>;
    getSeasons(seriesId: string): Promise<ReadonlyArray<unknown>>;
    getEpisodes(seasonId: string): Promise<ReadonlyArray<MediaItem>>;
  };
  readonly playback: {
    resolvePlaybackInfo(itemId: string): Promise<PlaybackInfoResult>;
    reportProgress(input: { itemId: string; positionSec?: number; state?: string }): Promise<unknown>;
  };
  readonly userData: {
    setPlayed(itemId: string, played: boolean): Promise<unknown>;
    toggleWatchlist(itemId: string, add?: boolean): Promise<unknown>;
  };
}

/** Creates an L1 `VodLibraryExtension` backed by Streaming OTT endpoints. */
export const createStreamingOttVodLibraryL1 = (
  deps: CreateStreamingOttVodLibraryDeps,
): VodLibraryExtension => {
  const { request, catalog, playback, userData } = deps;

  return {
    async getSeries(seriesId: string): Promise<VodSeriesSummary | null> {
      const [item, seasons, episodes] = await Promise.all([
        catalog.getItemDetails(seriesId),
        catalog.getSeasons(seriesId),
        catalog.getEpisodes(seriesId),
      ]);
      if (!item.id) return null;
      return {
        id: item.id,
        title: item.title,
        ...(item.synopsis ? { overview: item.synopsis } : {}),
        seasonCount: seasons.length,
        episodeCount: episodes.length,
        ...(typeof item.year === 'number' ? { year: item.year } : {}),
      };
    },
    async getSeasons(seriesId: string): Promise<ReadonlyArray<VodSeasonSummary>> {
      const seasons = await catalog.getSeasons(seriesId);
      return seasons.map((season, idx) => ({
        id: readStr(season, 'id', `${seriesId}-s${idx + 1}`),
        seriesId,
        seasonNumber: readNum(season, 'seasonNumber', readNum(season, 'season_number', idx + 1)),
        title: readStr(season, 'title', `Season ${idx + 1}`),
        episodeCount: readNum(season, 'episodeCount', readNum(season, 'episode_count', 0)),
      }));
    },
    async getEpisodes(seriesId: string, seasonId?: string): Promise<ReadonlyArray<VodEpisodeSummary>> {
      const targetSeason = seasonId ?? `${seriesId}-s1`;
      const episodes = await catalog.getEpisodes(targetSeason);
      return episodes.map((ep, idx) => ({
        id: ep.id,
        seriesId,
        seasonId: targetSeason,
        episodeNumber: readNum(ep, 'episodeNumber', idx + 1),
        title: ep.title,
        durationSec: ep.durationSec,
        ...(ep.resumeSec > 0 ? { resumeSec: ep.resumeSec } : {}),
      }));
    },
    async getTrickplay(itemId: string): Promise<VodTrickplaySheet | null> {
      const data = await request<RawTrickplayResponse>(
        'GET',
        `/playback/v2/${encodeURIComponent(itemId)}/trickplay`,
      );
      const spriteUrls = Array.isArray(data.sprite_urls) ? data.sprite_urls : [];

      if (spriteUrls.length === 0) return null;

      return {
        itemId,
        intervalMs: data.interval_ms ?? 10000,
        width: data.width ?? 320,
        height: data.height ?? 180,
        columns: data.columns ?? 5,
        rows: data.rows ?? 5,
        spriteUrls,
      };
    },
    async getMediaSegments(itemId: string): Promise<ReadonlyArray<VodMediaSegment>> {
      const info = await playback.resolvePlaybackInfo(itemId);
      return (info.skipSegments ?? []).map((seg, idx) => ({
        id: `${itemId}-seg-${idx}`,
        kind: seg.label || 'intro',
        startSec: seg.startSec,
        endSec: seg.endSec,
      }));
    },
    async getPlayState(itemId: string): Promise<VodPlayState> {
      const item = await catalog.getItemDetails(itemId);
      return {
        itemId: item.id || itemId,
        positionSec: item.resumeSec,
        played: item.played,
        isFavorite: item.isFavorite,
        playCount: item.played ? 1 : 0,
      };
    },
    async updatePlayState(itemId: string, patch: Partial<Omit<VodPlayState, 'itemId'>>): Promise<VodPlayState> {
      if (typeof patch.positionSec === 'number') {
        await playback.reportProgress({ itemId, positionSec: patch.positionSec, state: 'paused' });
      }
      if (typeof patch.played === 'boolean') await userData.setPlayed(itemId, patch.played);
      if (typeof patch.isFavorite === 'boolean') await userData.toggleWatchlist(itemId, patch.isFavorite);

      return {
        itemId,
        positionSec: patch.positionSec ?? 0,
        played: patch.played ?? false,
        isFavorite: patch.isFavorite ?? false,
        playCount: patch.playCount ?? (patch.played ? 1 : 0),
        ...(patch.lastPlayedAt ? { lastPlayedAt: patch.lastPlayedAt } : {}),
      };
    },
  };
};
