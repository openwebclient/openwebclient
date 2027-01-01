import type { SubtitleStyleOptions } from '@openwebclient/media-core/types';
import type { SkipSegment, SubtitleRecoveryAction } from '@openwebclient/data-types/media';
import { PLAY_METHOD, PLAYBACK_STATUS } from '@openwebclient/data-types/player';
import {
  CAPTION_TRACK_MODE, LOADING_STATE, SUBTITLE_SOURCE_KIND, SUBTITLE_STATUS_KIND,
  type LoadingState, type SubtitleSourceKind, type SubtitleStatusKind,
} from '../playerEnums.ts';
import { getPlayerPreferences, updatePlayerPreferences, type PlayerPreferences } from './playerPreferences.ts';

export {
  LOADING_STATE, LOADING_STATES, SUBTITLE_SOURCE_KIND, SUBTITLE_SOURCE_KINDS, SUBTITLE_STATUS_KIND, SUBTITLE_STATUS_KINDS,
  isLoadingState, isSubtitleSourceKind, isSubtitleStatusKind,
  type LoadingState, type SubtitleSourceKind, type SubtitleStatusKind,
} from '../playerEnums.ts';

/** Content rating badge code, advisory descriptors, and display window in seconds. */
export interface ContentRatingAdvisory {
  rating?: string;
  descriptors?: readonly string[];
  visibleSec?: number;
}

export { AUTOPLAY_NEXT_STORAGE_KEY } from './playerPreferences.ts';

/** Structured subtitle pipeline status surfaced in UI diagnostics and `sbc-subtitle-status` events. */
export interface SubtitleDiagnostics {
  readonly status: SubtitleStatusKind;
  readonly track: string;
  readonly message: string;
  readonly cueCount: number;
  readonly sourceKind: SubtitleSourceKind;
  readonly action?: SubtitleRecoveryAction | null;
}

/** Idle default subtitle diagnostics state when captions are turned off. */
export const DEFAULT_SUBTITLE_DIAGNOSTICS: SubtitleDiagnostics = Object.freeze({
  status: SUBTITLE_STATUS_KIND.OFF,
  track: CAPTION_TRACK_MODE.OFF,
  message: '',
  cueCount: 0,
  sourceKind: SUBTITLE_SOURCE_KIND.NONE,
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
  subtitleOffsetMs?: number;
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
  status: PLAYBACK_STATUS.IDLE,
  item: { title: 'No Media Loaded' },
  positionSec: 0,
  durationSec: 0,
  playbackRate: 1,
  playMethod: PLAY_METHOD.DIRECT_STREAM,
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
  loadingState: LOADING_STATE.IDLE,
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
    subtitleStyle: p.subtitleStyle
      ? { ...DEFAULT_PLAYER_STATE.subtitleStyle, ...p.subtitleStyle }
      : DEFAULT_PLAYER_STATE.subtitleStyle,
    autoplayNext: p.autoplayNext,
  };
};
