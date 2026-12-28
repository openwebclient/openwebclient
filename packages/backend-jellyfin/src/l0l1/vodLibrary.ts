import type {
  VodEpisodeSummary,
  VodLibraryExtension,
  VodMediaSegment,
  VodPlayState,
  VodSeasonSummary,
  VodSeriesSummary,
  VodTrickplaySheet,
} from '@openwebclient/backend-contract/l1';
import type { MediaItem } from '@openwebclient/backend-contract/types';
import type { TrickplayInfoResult } from '../streaming/trickplayNormalize.ts';
import type { NormalizedMediaSegment } from '../skipSegments.ts';

/** Dependencies required to expose the L1 `VodLibraryExtension` over Jellyfin catalog/playback/userData slices. */
export interface CreateJellyfinVodLibraryDeps {
  readonly catalog: {
    getItemDetails(itemId: string): Promise<MediaItem>;
    getSeasons(seriesId: string): Promise<MediaItem[]>;
    getEpisodes(seriesId: string, seasonId?: string): Promise<MediaItem[]>;
  };
  readonly playback: {
    fetchTrickplayInfo(itemId: string): Promise<TrickplayInfoResult>;
    fetchMediaSegments(itemId: string): Promise<NormalizedMediaSegment[]>;
    reportPlaybackProgress(input: { itemId: string; positionSec?: number; state?: string }): Promise<unknown>;
  };
  readonly userData: {
    setPlayed(itemId: string, played: boolean): Promise<unknown>;
    toggleWatchlist(itemId: string, add?: boolean): Promise<unknown>;
  };
}

/** Creates an L1 `VodLibraryExtension` backed by Jellyfin REST endpoints. */
export function createJellyfinVodLibraryExtension(deps: CreateJellyfinVodLibraryDeps): VodLibraryExtension {
  const { catalog, playback, userData } = deps;

  return {
    async getSeries(seriesId: string): Promise<VodSeriesSummary | null> {
      const [item, seasons, episodes] = await Promise.all([
        catalog.getItemDetails(seriesId),
        catalog.getSeasons(seriesId),
        catalog.getEpisodes(seriesId),
      ]);
      if (!item || !item.id) return null;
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
      const items = await catalog.getSeasons(seriesId);
      return items.map((s, idx) => ({
        id: s.id,
        seriesId,
        seasonNumber: typeof s['seasonNumber'] === 'number' ? s['seasonNumber'] : idx + 1,
        title: s.title,
        episodeCount: Array.isArray(s.episodes) ? s.episodes.length : 0,
      }));
    },
    async getEpisodes(seriesId: string, seasonId?: string): Promise<ReadonlyArray<VodEpisodeSummary>> {
      const items = await catalog.getEpisodes(seriesId, seasonId);
      return items.map((ep, idx) => ({
        id: ep.id,
        seriesId,
        seasonId: seasonId ?? ep.libraryId ?? '',
        episodeNumber: typeof ep['episodeNumber'] === 'number' ? ep['episodeNumber'] : idx + 1,
        title: ep.title,
        durationSec: ep.durationSec,
        ...(ep.resumeSec > 0 ? { resumeSec: ep.resumeSec } : {}),
      }));
    },
    async getTrickplay(itemId: string): Promise<VodTrickplaySheet | null> {
      const info = await playback.fetchTrickplayInfo(itemId);
      if (!info.available || info.cues.length === 0) return null;
      return {
        itemId,
        intervalMs: info.intervalMs,
        width: info.width,
        height: info.height,
        columns: info.tileWidth,
        rows: info.tileHeight,
        spriteUrls: Array.from(new Set(info.cues.map((c) => c.tileUrl))),
      };
    },
    async getMediaSegments(itemId: string): Promise<ReadonlyArray<VodMediaSegment>> {
      const segments = await playback.fetchMediaSegments(itemId);
      return segments.map((s, idx) => ({
        id: s.id ?? `${itemId}-seg-${idx}`,
        kind: s.type === 'ad' ? 'commercial' : s.type,
        startSec: s.startSec,
        endSec: s.endSec,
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
        await playback.reportPlaybackProgress({ itemId, positionSec: patch.positionSec, state: 'paused' });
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
}
