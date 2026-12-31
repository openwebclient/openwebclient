import type { MediaItem, SkipSegment } from './media.ts';

/** Timed subtitle cue interval in playback seconds (`startSec < endSec`). */
export interface SubtitleCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

/** User-configurable closed-caption appearance settings mapped to CSS overlay styles. */
export interface SubtitleStyleOptions {
  fontSize?: 'small' | 'medium' | 'large' | string;
  backgroundOpacity?: number;
  edgeStyle?: 'none' | 'drop-shadow' | 'outline' | string;
  color?: string;
}

/** Scrubbing thumbnail cue range in seconds with an optional sprite URL. */
export interface TrickplayCue {
  startSec: number;
  endSec: number;
  spriteUrl?: string;
  [key: string]: unknown;
}

/** Device-derived playback ceiling for bitrate (Kbps), buffering, and DRM preference. */
export interface PlaybackHardwareConfig {
  maxBitrateKbps: number;
  bufferGoalSec: number;
  gapJumpToleranceSec: number;
  lowMemoryMode: boolean;
  preferredDrm: string | null;
}

/** Complete immutable state snapshot of the media playback engine. */
export interface PlaybackState {
  status: string;
  item: (Partial<MediaItem> & { id: string; skipSegments?: SkipSegment[] }) | null;
  positionSec: number;
  durationSec: number;
  playbackRate: number;
  playMethod: string;
  streamUrl: string | null;
  audioTrack: string;
  audioTracks: string[];
  subtitleTrack: string;
  subtitleTracks: string[];
  subtitleStyle: SubtitleStyleOptions;
  isLive: boolean;
  activeSkipSegment: SkipSegment | null;
  activeAdBreak: Record<string, unknown> | null;
  upNextItem: Record<string, unknown> | null;
  upNextCountdownSec: number;
  activeStreams: number;
  hardwareConfig: PlaybackHardwareConfig;
}

/** Aggregated playback quality-of-service counters (startup latency, rebuffers, gap jumps). */
export interface QosMetrics {
  startupTimeMs: number | null;
  rebufferCount: number;
  rebufferDurationMs: number;
  gapJumpCount: number;
  activeEngine: string;
}

/** Finite `[start, end]` presentation timeline window in seconds reported by an adaptive engine. */
export interface MediaSeekRange { readonly start: number; readonly end: number }

/** Selectable video rendition height (and optional peak bitrate) exposed by an adaptive adapter. */
export interface VideoQualityLevel { readonly height: number; readonly bandwidth?: number }

/** Uniform adapter surface implemented by adaptive streaming engines (Shaka, DASH, HLS). */
export interface StreamAdapterLike {
  engine?: string;
  isLive?(): boolean;
  getSeekRange?(): MediaSeekRange | null;
  selectAudioLanguage?(lang: string): void;
  selectTextTrack?(lang: string): void;
  getAudioLanguages?(): string[];
  getTextTracks?(): unknown[];
  getQualityLevels?(): ReadonlyArray<VideoQualityLevel>;
  /** Restricts adaptive video to renditions at or below `maxHeight`; `null` restores unconstrained ABR. */
  setQualityCeiling?(maxHeight: number | null): boolean;
  getStats?(): unknown;
  destroy?(): Promise<void> | void;
}

/** License server URLs keyed by DRM scheme (Widevine, PlayReady, FairPlay, or custom map). */
export interface DrmConfigInput {
  widevineUrl?: string;
  playreadyUrl?: string;
  fairplayUrl?: string;
  servers?: Record<string, string>;
}

/** Structural subset of `HTMLVideoElement` required by playback drivers and DRM controllers. */
export interface VideoElementLike {
  src: string;
  currentTime: number;
  duration: number;
  playbackRate: number;
  buffered?: { length: number; start(i: number): number; end(i: number): number };
  load?(): void;
  play?(): Promise<void>;
  pause?(): void;
  setMediaKeys?(keys: unknown): Promise<void>;
  requestPictureInPicture?(): Promise<unknown>;
  addEventListener?(type: string, listener: (ev: unknown) => void): void;
  removeEventListener?(type: string, listener: (ev: unknown) => void): void;
}

/** Parameters passed to `PlayerDriverPort.loadStream` to initialize or switch playback. */
export interface PlayerDriverLoadParams {
  readonly streamUrl?: string;
  readonly format?: string;
  readonly drm?: DrmConfigInput | null;
  readonly autoplay?: boolean;
  readonly loadTimeoutMs?: number;
  readonly [key: string]: unknown;
}

/** Result returned by `PlayerDriverPort.loadStream` identifying the active streaming engine. */
export interface PlayerDriverLoadResult {
  readonly activeEngine: string;
  readonly streamUrl: string;
  readonly adapter: StreamAdapterLike | null;
}

/** Wave-0 dependency-inversion port implemented by video and audio playback drivers. */
export interface PlayerDriverPort {
  getQos(): QosMetrics;
  getActiveAdapter(): StreamAdapterLike | null;
  setRate(rate: number): number;
  seekTo?(sec: number): number;
  selectAudioTrack(lang: string): void;
  selectTextTrack(lang: string): void;
  requestPictureInPicture(): Promise<boolean>;
  loadStream(params: PlayerDriverLoadParams): Promise<PlayerDriverLoadResult>;
  destroy(): void;
}

/** Factory function creating a `PlayerDriverPort` bound to a target `VideoElementLike` and options. */
export type PlayerDriverFactory<TOptions = Record<string, unknown>> = (options?: TOptions & { readonly videoElement?: VideoElementLike }) => PlayerDriverPort;
export type { AudioQueueState, AudioTrackItem, RepeatMode } from './audio.ts';
export { isPlayerCommand, PLAYER_COMMAND, PLAYER_COMMANDS, type PlayerCommand } from './playerCommands.ts';
export { isPlayerEvent, PLAYBACK_EVENT_PREFIX, PLAYER_EVENT, PLAYER_EVENT_PREFIX, PLAYER_EVENTS, type PlayerEvent } from './playerEvents.ts';
