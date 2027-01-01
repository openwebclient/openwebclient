import type {
  PlaybackAudioTrackDescriptor,
  PlaybackSubtitleTrackDescriptor,
} from '@openwebclient/data-types/backend';
import type { PlayMethod } from '@openwebclient/data-types/player';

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
  readonly assSubtitleUrl?: string | null;
  readonly subtitlesUrl?: string | null;
  readonly subtitleFallbackUrls?: ReadonlyArray<string>;
  readonly subtitleRequiresServerBurnIn?: boolean;
  readonly fontAttachmentUrls?: ReadonlyArray<string>;
  readonly subtitleTracks?: ReadonlyArray<string>;
  readonly skipSegments?: ReadonlyArray<import('@openwebclient/data-types').SkipSegment>;
}

/** Structural resolved playback metadata returned by an optional backend `resolvePlaybackInfo` hook. */
export interface ResolvedPlaybackInfoLike {
  readonly mediaSourceId?: string;
  readonly playSessionId?: string | null;
  readonly streamUrl?: string;
  readonly format?: string;
  readonly playMethod?: PlayMethod;
  readonly assSubtitleUrl?: string | null;
  readonly subtitlesUrl?: string | null;
  readonly subtitleFallbackUrls?: ReadonlyArray<string>;
  readonly subtitleRequiresServerBurnIn?: boolean;
  readonly fontAttachmentUrls?: ReadonlyArray<string>;
  readonly audioTracks?: ReadonlyArray<string>;
  readonly subtitleTracks?: ReadonlyArray<string>;
  readonly audioTrackDescriptors?: ReadonlyArray<PlaybackAudioTrackDescriptor>;
  readonly subtitleTrackDescriptors?: ReadonlyArray<PlaybackSubtitleTrackDescriptor>;
  readonly skipSegments?: ReadonlyArray<import('@openwebclient/data-types').SkipSegment>;
  readonly trickplayCues?: ReadonlyArray<Record<string, unknown>>;
  readonly adBreaks?: ReadonlyArray<Record<string, unknown>>;
}

/** Structural action feedback guard tracking pending/settled/failed playback transitions. */
export interface PlaybackFeedbackLike {
  begin(action: string, message: string): boolean;
  settle(action: string, message: string): void;
  fail(action: string, message: string): void;
}

/** Structural constructor signature for a lazily loaded `jassub` / WASM `libass` renderer. */
export interface JassubConstructorTargetLike {
  new (options: {
    video: HTMLVideoElement;
    subContent: string;
    workerUrl?: string;
    wasmUrl?: string;
    fonts?: ReadonlyArray<string>;
  }): {
    setTrack(assContent: string): void;
    resize?(): void;
    destroy(): void;
  };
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
    readonly subtitlesUrl?: string | null;
    readonly subtitleFallbackUrls?: ReadonlyArray<string>;
    readonly subtitleRequiresServerBurnIn?: boolean;
    readonly assSubtitleUrl?: string | null;
    readonly fontAttachmentUrls?: ReadonlyArray<string>;
    readonly jassubWorkerUrl?: string;
    readonly jassubWasmUrl?: string;
    readonly jassubLoader?: () => Promise<JassubConstructorTargetLike | null>;
    readonly audioTracks?: ReadonlyArray<string>;
    readonly subtitleTracks?: ReadonlyArray<string>;
  }): Promise<TResult>;
}

/** Structural playback engine interface decoupled from `@openwebclient/media-core`. */
export interface PlaybackEngineTargetLike<TItem extends PlaybackActionItemLike = PlaybackActionItemLike> {
  load(item: TItem, options?: unknown): void;
  seek?(targetSec: number): unknown;
}

/** Optional per-invocation playback options (e.g., deep-link start time and L0 track IDs). */
export interface PlaybackActionPlayOptions {
  readonly startTimeSec?: number | null | undefined;
  readonly audioTrackId?: string | undefined;
  readonly subtitleTrackId?: string | null | undefined;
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
  readonly resolvePlaybackInfo?: (
    item: TItem,
    options?: PlaybackActionPlayOptions,
  ) => Promise<ResolvedPlaybackInfoLike | null> | ResolvedPlaybackInfoLike | null;
  readonly resolveNextItem?: (item: TItem) => Promise<TItem | null> | TItem | null;
  readonly preflightCheck?: (item: TItem) => string | null;
  readonly jassubWorkerUrl?: string;
  readonly jassubWasmUrl?: string;
  readonly jassubLoader?: () => Promise<JassubConstructorTargetLike | null>;
  readonly defaultSource?: TSource;
}
