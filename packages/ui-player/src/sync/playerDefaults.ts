import type { SubtitleStyleOptions } from '@openwebclient/media-core/types';
import type { ContentRatingAdvisory, LoadingState } from '../constants.ts';
import type { SkipSegment } from '@openwebclient/backend-contract/types';

/** Diagnostic classification distinguishing missing subtitle sources from fetch, parse, or render failures. */
export type SubtitleStatusKind =
  | 'off'
  | 'active-cues'
  | 'active-native'
  | 'active-ass'
  | 'source-unavailable'
  | 'fetch-error'
  | 'parse-error'
  | 'render-error';

/** Structured subtitle pipeline status surfaced in UI diagnostics and `sbc-subtitle-status` events. */
export interface SubtitleDiagnostics {
  readonly status: SubtitleStatusKind;
  readonly track: string;
  readonly message: string;
  readonly cueCount: number;
  readonly sourceKind: 'none' | 'sidecar-vtt' | 'sidecar-ass' | 'embedded-stream';
}

/** Idle default subtitle diagnostics state when captions are turned off. */
export const DEFAULT_SUBTITLE_DIAGNOSTICS: SubtitleDiagnostics = Object.freeze({
  status: 'off',
  track: 'off',
  message: '',
  cueCount: 0,
  sourceKind: 'none',
});

/** Renderable view state synchronized into `SbcVideoPlayer` shadow DOM controls. */
export interface PlayerViewState {
  status: string;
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

/** LocalStorage key persisting the user's opt-in autoplay-next preference across sessions. */
export const AUTOPLAY_NEXT_STORAGE_KEY = 'sbc-player-autoplay-next';

/** Reads persisted autoplay-next preference (defaults to `false` to prevent unintended auto-advance). */
export function readStoredAutoplayNext(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(AUTOPLAY_NEXT_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Persists the user's autoplay-next toggle preference safely in `localStorage`. */
export function writeStoredAutoplayNext(enabled: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUTOPLAY_NEXT_STORAGE_KEY, enabled ? 'true' : 'false');
    }
  } catch (err) {
    if (!err) return;
  }
}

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
