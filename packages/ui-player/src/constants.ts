import type { SkipSegment } from '@openwebclient/backend-contract/types';
import type { ParsedBif } from '@openwebclient/media-core/bifParser';
import type { LibassSubtitleBridge } from '@openwebclient/media-core/jellyfin/assRendererBridge';
import type { DrmConfigInput, QosMetrics, StreamAdapterLike, SubtitleCue } from '@openwebclient/media-core/types';
import type { BifThumbPreviewController } from './bifThumbPreview.ts';
import type { PlayerViewState, SubtitleDiagnostics } from './sync/playerDefaults.ts';
import type { PlayerQualityCeiling, PlayerSkipMode } from './sync/playerPreferencesSchema.ts';
import type { PlayerElements } from './template.ts';

export {
  AUTOPLAY_NEXT_STORAGE_KEY,
  DEFAULT_PLAYER_STATE,
  DEFAULT_SUBTITLE_DIAGNOSTICS,
  readStoredAutoplayNext,
  readStoredPlaybackSpeed,
  writeStoredAutoplayNext,
  writeStoredPlaybackSpeed,
  type PlayerViewState,
  type SubtitleDiagnostics,
  type SubtitleStatusKind,
} from './sync/playerDefaults.ts';

/** Visible loading overlay phase for initial stream load, scrubbing/seeking, and buffering stalls. */
export type LoadingState = 'idle' | 'loading' | 'seeking' | 'buffering';

/** Trigger that caused a skip seek, distinguishing automatic and user-initiated skips. */
export type SkipTrigger = 'manual' | 'auto';

/** Immutable undo snapshot captured before a skip seek mutates playback position. */
export interface SkipUndoState {
  readonly segment: SkipSegment;
  readonly previousSec: number;
  readonly previousStatus: string;
  readonly trigger: SkipTrigger;
}

/** Render-ready skip mode, undo, and polite live-status context for HUD controls. */
export interface SkipUiState {
  readonly skipMode: PlayerSkipMode;
  readonly canUndo: boolean;
  readonly statusText: string;
}

/** Structural playback driver contract consumed by `SbcVideoPlayer` UI sync helpers. */
export interface PlayerDriverLike {
  getQos(): QosMetrics;
  getActiveAdapter(): StreamAdapterLike | null;
  setRate(rate: number): number;
  selectAudioTrack(lang: string): void;
  selectTextTrack(lang: string): void;
  requestPictureInPicture(): Promise<boolean>;
  loadStream(opts: {
    streamUrl?: string;
    format?: string;
    drm?: DrmConfigInput | null;
    autoplay?: boolean;
    [key: string]: unknown;
  }): Promise<{
    activeEngine: string;
    streamUrl: string;
    adapter: StreamAdapterLike | null;
  }>;
  destroy(): void;
}

/** Internal host contract shared between `SbcVideoPlayer` and its event/loader controllers. */
export interface VideoPlayerHostLike extends EventTarget {
  _els: PlayerElements | null;
  _driver: PlayerDriverLike | null;
  _streamGatewayUrl?: string | null;
  _state: PlayerViewState;
  _hasMediaSource?: boolean;
  _resolvedMediaDurationSec?: number;
  _frameRate?: number;
  _autoplayNext?: boolean;
  _playbackStatusText?: string;
  _cues: SubtitleCue[];
  _liveStartPosSec?: number | null;
  _streamTextTracks?: string[];
  _subtitleDiag?: SubtitleDiagnostics;
  _manualCaption?: string;
  _subStatusTimer?: ReturnType<typeof setTimeout> | null;
  _subtitleLoadError?: { kind: 'fetch-error' | 'parse-error' | 'render-error'; message: string } | null;
  _unbindTracks?: (() => void) | null;
  _skipSegments?: SkipSegment[];
  _autoSkipIntros?: boolean;
  _skippedSegmentKeys?: Set<string>;
  _skipItemId?: string | null;
  _lastSkip?: SkipUndoState | null;
  _skipStatusText?: string;
  _assBridge?: LibassSubtitleBridge | null;
  _bif: ParsedBif | null;
  _bifPreview: BifThumbPreviewController;
  _qos: QosMetrics | null;
  _errorMessage: string;
  _showQos?: boolean;
  loadMedia?(options: Record<string, unknown>): Promise<unknown>;
  ensureDom(): void;
  updateTimeline(): void;
  updateCaption(): void;
  updateStatusAndButtons(): void;
  updateBanners(): void;
  updateQos(): void;
  updateView(): void;
  setPlaybackSpeed?(rate: number): number;
  setQualityCeiling?(ceiling: PlayerQualityCeiling): PlayerQualityCeiling;
  toggleTheater?(): boolean;
  toggleShortcutHelp?(): boolean;
}

/** Content rating badge code, advisory descriptors, and display window in seconds. */
export interface ContentRatingAdvisory {
  rating?: string;
  descriptors?: readonly string[];
  visibleSec?: number;
}
