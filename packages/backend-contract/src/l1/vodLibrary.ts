/** L1 capability identifier for VOD series, trickplay, media segments, and play-state sync. */
export const VOD_LIBRARY_CAPABILITY = 'vodLibrary' as const;

/** Series metadata returned by `VodLibraryExtension`. */
export interface VodSeriesSummary {
  readonly id: string;
  readonly title: string;
  readonly overview?: string;
  readonly seasonCount: number;
  readonly episodeCount: number;
  readonly year?: number;
}

/** Season metadata belonging to a VOD series. */
export interface VodSeasonSummary {
  readonly id: string;
  readonly seriesId: string;
  readonly seasonNumber: number;
  readonly title: string;
  readonly episodeCount: number;
}

/** Episode metadata belonging to a VOD season. */
export interface VodEpisodeSummary {
  readonly id: string;
  readonly seriesId: string;
  readonly seasonId: string;
  readonly episodeNumber: number;
  readonly title: string;
  readonly durationSec: number;
  readonly resumeSec?: number;
}

/** Sprite-sheet trickplay metadata for timeline scrubbing previews. */
export interface VodTrickplaySheet {
  readonly itemId: string;
  readonly intervalMs: number;
  readonly width: number;
  readonly height: number;
  readonly columns: number;
  readonly rows: number;
  readonly spriteUrls: ReadonlyArray<string>;
}

/** Skip-able or interactive media segment boundary (intro, outro, recap, preview). */
export interface VodMediaSegment {
  readonly id: string;
  readonly kind: 'intro' | 'outro' | 'recap' | 'preview' | 'commercial' | (string & {});
  readonly startSec: number;
  readonly endSec: number;
}

/** Persisted per-user playback position and completion state for a VOD item. */
export interface VodPlayState {
  readonly itemId: string;
  readonly positionSec: number;
  readonly played: boolean;
  readonly isFavorite: boolean;
  readonly playCount: number;
  readonly lastPlayedAt?: string;
}

/** Opt-in L1 extension for episodic VOD hierarchies, trickplay, segments, and play-state. */
export interface VodLibraryExtension {
  getSeries(seriesId: string): Promise<VodSeriesSummary | null>;
  getSeasons(seriesId: string): Promise<ReadonlyArray<VodSeasonSummary>>;
  getEpisodes(seriesId: string, seasonId?: string): Promise<ReadonlyArray<VodEpisodeSummary>>;
  getTrickplay(itemId: string): Promise<VodTrickplaySheet | null>;
  getMediaSegments(itemId: string): Promise<ReadonlyArray<VodMediaSegment>>;
  getPlayState(itemId: string): Promise<VodPlayState>;
  updatePlayState(itemId: string, patch: Partial<Omit<VodPlayState, 'itemId'>>): Promise<VodPlayState>;
}

/** Runtime guard verifying whether `value` implements `VodLibraryExtension`. */
export const isVodLibraryExtension = (value: unknown): value is VodLibraryExtension => {
  if (!value || typeof value !== 'object') return false;
  return (
    typeof Reflect.get(value, 'getSeries') === 'function' &&
    typeof Reflect.get(value, 'getSeasons') === 'function' &&
    typeof Reflect.get(value, 'getEpisodes') === 'function' &&
    typeof Reflect.get(value, 'getTrickplay') === 'function' &&
    typeof Reflect.get(value, 'getMediaSegments') === 'function' &&
    typeof Reflect.get(value, 'getPlayState') === 'function' &&
    typeof Reflect.get(value, 'updatePlayState') === 'function'
  );
};
