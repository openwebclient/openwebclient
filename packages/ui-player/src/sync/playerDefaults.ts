import type { SubtitleStyleOptions } from '@openwebclient/media-core/types';
import type { SkipSegment, SubtitleRecoveryAction } from '@openwebclient/data-types/media';
import {
  getPlayerPreferences,
  updatePlayerPreferences,
  type PlayerPreferences,
} from './playerPreferences.ts';

/** Visible loading overlay phase for initial stream load, scrubbing/seeking, and buffering stalls. */
export type LoadingState = 'idle' | 'loading' | 'seeking' | 'buffering';

/** Content rating badge code, advisory descriptors, and display window in seconds. */
export interface ContentRatingAdvisory {
  rating?: string;
  descriptors?: readonly string[];
  visibleSec?: number;
}

export { AUTOPLAY_NEXT_STORAGE_KEY } from './playerPreferences.ts';

/** Diagnostic classification distinguishing missing subtitle sources from fetch, parse, or render failures. */
export type SubtitleStatusKind =
  | 'off'
  | 'active-cues'
  | 'active-native'
  | 'active-ass'
  | 'fallback-active'
  | 'source-unavailable'
  | 'fetch-error'
  | 'parse-error'
  | 'render-error'
  | 'bitmap-burnin-required'
  | 'extraction-failed';

/** Structured subtitle pipeline status surfaced in UI diagnostics and `sbc-subtitle-status` events. */
export interface SubtitleDiagnostics {
  readonly status: SubtitleStatusKind;
  readonly track: string;
  readonly message: string;
  readonly cueCount: number;
  readonly sourceKind: 'none' | 'sidecar-vtt' | 'sidecar-ass' | 'embedded-stream';
  readonly action?: SubtitleRecoveryAction | null;
}

/** Idle default subtitle diagnostics state when captions are turned off. */
export const DEFAULT_SUBTITLE_DIAGNOSTICS: SubtitleDiagnostics = Object.freeze({
  status: 'off',
  track: 'off',
  message: '',
  cueCount: 0,
  sourceKind: 'none',
  action: null,
});

/** Renderable view state synchronized into `SbcVideoPlayer` shadow DOM controls. */
export interface PlayerViewState {
  status: string;
  autoplayBlocked?: boolean;
  item?: { id?: string; title?: string; rating?: string; [key: string]: unknown } | null;
  positionSec: number;
  durationSec: number;
  playbackRate: number;
  playMethod: string;
  audioTrack: string;
  audioTracks: string[];
  subtitleTrack: string;
  subtitleTracks: string[];
  subtitleStyle: SubtitleStyleOptions;
  isLive: boolean;
  liveEdgeSec?: number | null;
  seekableStartSec?: number | null;
  loadingState?: LoadingState;
  contentRating?: ContentRatingAdvisory | null;
  activeSkipSegment: SkipSegment | null;
  activeAdBreak: { remainingSec?: number; [key: string]: unknown } | null;
  upNextItem: { id?: string; title?: string; [key: string]: unknown } | null;
  upNextCountdownSec: number;
  autoplayNext?: boolean;
  frameRate?: number;
}

/** Reads persisted autoplay-next preference through the shared preferences store (defaults `false`). */
export const readStoredAutoplayNext = (): boolean => {
  return getPlayerPreferences().autoplayNext;
};

/** Persists the user's autoplay-next toggle via the shared preferences store without throwing. */
export const writeStoredAutoplayNext = (enabled: boolean): void => {
  updatePlayerPreferences({ autoplayNext: Boolean(enabled) });
};

/** Reads the persisted playback speed through the shared preferences store (defaults `1`). */
export const readStoredPlaybackSpeed = (): number => {
  return getPlayerPreferences().playbackSpeed;
};

/** Persists a playback speed through the shared store; invalid/out-of-range rates reset to `1`. */
export const writeStoredPlaybackSpeed = (rate: number): number => {
  return updatePlayerPreferences({ playbackSpeed: rate }).playbackSpeed;
};

/** Initial idle `PlayerViewState` defaults applied before any media stream is loaded. */
export const DEFAULT_PLAYER_STATE: PlayerViewState = Object.freeze({
  status: 'idle',
  item: { title: 'No Media Loaded' },
  positionSec: 0,
  durationSec: 0,
  playbackRate: 1,
  playMethod: 'DirectStream',
  audioTrack: 'default',
  audioTracks: [],
  subtitleTrack: 'off',
  subtitleTracks: ['off'],
  subtitleStyle: {
    fontSize: 'medium',
    backgroundOpacity: 0.75,
    edgeStyle: 'drop-shadow',
  },
  isLive: false,
  liveEdgeSec: null,
  seekableStartSec: null,
  loadingState: 'idle',
  contentRating: null,
  activeSkipSegment: null,
  activeAdBreak: null,
  upNextItem: null,
  upNextCountdownSec: 0,
  autoplayNext: false,
  frameRate: 24,
});

/**
 * Builds the initial view state from persisted player preferences.
 * Precedence: sanitized persisted values > explicit `DEFAULT_PLAYER_PREFERENCES` defaults.
 */
export const createInitialPlayerViewState = (p: PlayerPreferences = getPlayerPreferences()): PlayerViewState => {
  return {
    ...DEFAULT_PLAYER_STATE,
    playbackRate: p.playbackSpeed,
    audioTrack: p.preferredAudioTrack,
    subtitleTrack: p.subtitleLanguage,
    autoplayNext: p.autoplayNext,
  };
};
