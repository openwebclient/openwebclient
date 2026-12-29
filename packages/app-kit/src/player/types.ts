/** Command payload emitted by `<sbc-video-player>` transport controls. */
export interface PlayerActionDetail {
  readonly command?: string;
  readonly subtitleTrack?: string;
  readonly audioTrack?: string;
  readonly rate?: number;
}

/** Structural season input accepted by `buildEpisodeDrawerSeasons`. */
export interface RawSeasonLike {
  readonly id?: string;
  readonly title?: string;
}

/** Structural episode input accepted by `buildEpisodeDrawerSeasons`. */
export interface RawEpisodeLike {
  readonly id: string;
  readonly title: string;
  readonly seasonId?: string;
  readonly episodeNumber?: number;
  readonly durationLabel?: string;
  readonly progressPct?: number;
}

/** Tiled JPEG Trickplay metadata describing sprite sheets for instant hover scrubbing. */
export interface TrickplayManifest {
  readonly serverUrl: string;
  readonly itemId: string;
  readonly width: number;
  readonly height: number;
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly thumbnailCount: number;
  readonly intervalMs: number;
  readonly mediaSourceId?: string;
}

/** Resolved sprite sheet URL and CSS pixel offsets for rendering a Trickplay hover tile. */
export interface TrickplayTileFrame {
  readonly spriteUrl: string;
  readonly sheetIndex: number;
  readonly tileIndex: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
  readonly backgroundPosition: string;
  readonly backgroundSize: string;
  readonly clampedTimeSec: number;
}

/** Normalized MediaSegment entry (`Intro`/`Outro`/`Recap`/`Commercial`/`Preview`). */
export interface MediaSegmentRecord {
  readonly id: string;
  readonly type: 'Intro' | 'Outro' | 'Recap' | 'Commercial' | 'Preview' | 'Unknown';
  readonly startSec: number;
  readonly endSec: number;
}

/** Raw Jellyfin `/MediaSegments/{itemId}` entry shape using 100-nanosecond ticks. */
export interface RawMediaSegmentDto {
  readonly Id?: string;
  readonly Type?: string;
  readonly StartTicks?: number;
  readonly EndTicks?: number;
}

/** Policy controlling automatic vs. prompt-only skipping for MediaSegments. */
export interface SegmentSkipPolicy {
  readonly autoSkipIntro?: boolean;
  readonly autoSkipOutro?: boolean;
  readonly autoSkipRecap?: boolean;
}

/** Evaluation verdict for the current playback position against loaded MediaSegments. */
export interface SegmentSkipEvaluation {
  readonly activeSegment: MediaSegmentRecord | null;
  readonly shouldAutoSkip: boolean;
  readonly targetSeekSec: number | null;
  readonly buttonLabel: string | null;
}

/** Structural media item accepted by `createPlaybackActionController`. */
export interface PlaybackActionItemLike {
  readonly id: string;
  readonly title: string;
  readonly streamUrl: string;
  readonly streamFormat: string;
  readonly durationSec: number;
  readonly synopsis?: string;
  readonly posterUrl?: string;
  readonly isLive?: boolean;
  readonly hasEmbeddedSubtitles?: boolean;
  readonly skipSegments?: ReadonlyArray<import('@openwebclient/data-types').SkipSegment>;
}

/** Structural action feedback guard tracking pending/settled/failed playback transitions. */
export interface PlaybackFeedbackLike {
  begin(action: string, message: string): boolean;
  settle(action: string, message: string): void;
  fail(action: string, message: string): void;
}

/** Structural mounted player element interface decoupled from `@openwebclient/ui-player`. */
export interface MountedPlaybackTargetLike<TDevice = unknown, TEventBus = unknown, TResult = unknown> {
  loadMedia(options: {
    readonly streamUrl: string;
    readonly format: string;
    readonly deviceContext: TDevice;
    readonly eventBus: TEventBus;
    readonly autoplay: boolean;
    readonly posterUrl: string | null;
    readonly subtitlesText: string | null;
  }): Promise<TResult>;
}

/** Structural playback engine interface decoupled from `@openwebclient/media-core`. */
export interface PlaybackEngineTargetLike<TItem extends PlaybackActionItemLike = PlaybackActionItemLike> {
  load(item: TItem, options?: unknown): void;
  seek?(targetSec: number): unknown;
}

/** Optional per-invocation playback options (e.g., deep-link start time). */
export interface PlaybackActionPlayOptions {
  readonly startTimeSec?: number | null | undefined;
}

/** Dependencies injected into `createPlaybackActionController`. */
export interface PlaybackActionControllerOptions<
  TItem extends PlaybackActionItemLike = PlaybackActionItemLike,
  TSource extends string = string,
  TDevice = unknown,
  TEventBus = unknown,
  TResult = unknown,
> {
  readonly navigate: (path: string) => void;
  readonly notify: (message: string) => void;
  readonly feedback: PlaybackFeedbackLike;
  readonly getDeviceContext: () => TDevice;
  readonly eventBus: TEventBus;
  readonly getActiveItems: () => ReadonlyArray<TItem>;
  readonly setActivePlayingItem: (item: TItem | null) => void;
  readonly getPlayer: () => PlaybackEngineTargetLike<TItem>;
  readonly setStreamLoaded: (loaded: boolean) => void;
  readonly ensurePlayerMounted: () =>
    | Promise<MountedPlaybackTargetLike<TDevice, TEventBus, TResult> | null>
    | MountedPlaybackTargetLike<TDevice, TEventBus, TResult>
    | null;
  readonly renderState: () => void;
  readonly setBusy?: (source: TSource, itemId: string, busy: boolean) => void;
  readonly focusPlayerHeading?: () => void;
  readonly buildSubtitlesText?: (item: TItem) => Promise<string | null> | string | null;
  readonly defaultSource?: TSource;
}
