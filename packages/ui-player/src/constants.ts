import type { SkipSegment, SubtitleRecoveryAction } from '@openwebclient/data-types/media';
import type { ParsedBif } from '@openwebclient/media-parsers/bif';
import type { LibassSubtitleBridge } from '@openwebclient/subtitle-ass/assRendererBridge';
import type { DrmConfigInput, QosMetrics, StreamAdapterLike, SubtitleCue } from '@openwebclient/media-core/types';
import type { BifThumbPreviewController } from './bifThumbPreview.ts';
import type {
  PlayerViewState,
  SubtitleDiagnostics,
} from './sync/playerDefaults.ts';
import type { SkipTrigger, SubtitleLoadErrorKind } from './playerEnums.ts';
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
  type ContentRatingAdvisory,
  type LoadingState,
  type PlayerViewState,
  type SubtitleDiagnostics,
  type SubtitleStatusKind,
} from './sync/playerDefaults.ts';
export {
  CAPTION_TRACK_MODE,
  CAPTION_TRACK_MODES,
  LOADING_STATE,
  LOADING_STATES,
  SKIP_TRIGGER,
  SKIP_TRIGGERS,
  SUBTITLE_LOAD_ERROR_KIND,
  SUBTITLE_LOAD_ERROR_KINDS,
  SUBTITLE_SOURCE_KIND,
  SUBTITLE_SOURCE_KINDS,
  SUBTITLE_STATUS_KIND,
  SUBTITLE_STATUS_KINDS,
  isCaptionTrackMode,
  isLoadingState,
  isSkipTrigger,
  isSubtitleLoadErrorKind,
  isSubtitleSourceKind,
  isSubtitleStatusKind,
  type CaptionTrackMode,
  type SkipTrigger,
  type SubtitleLoadErrorKind,
  type SubtitleSourceKind,
} from './playerEnums.ts';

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
    autoplay?: { started: boolean; mutedFallback: boolean; blockedReason: string | null };
  }>;
  destroy(): void;
}

/** Structured subtitle load error attached to a player host. */
export interface SubtitleLoadError {
  readonly kind: SubtitleLoadErrorKind;
  readonly message: string;
  readonly action?: SubtitleRecoveryAction;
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
  _subtitleFallbackActive?: boolean;
  _lastSubtitleTrackManifest?: ReadonlyArray<string>;
  _subtitleLoadError?: SubtitleLoadError | null;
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
  _dismissedUpNextKey?: string | null;
  _showQos?: boolean;
  _autoplayMuted?: boolean;
  _autoplayBlocked?: boolean;
  _lastLoadMediaOptions?: Record<string, unknown> | null;
  _clearStartupWatchdog?: (() => void) | null;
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
