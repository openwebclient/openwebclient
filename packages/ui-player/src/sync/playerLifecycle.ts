import type { SkipSegment } from '@openwebclient/data-types/media';
import { PLAYBACK_STATUS } from '@openwebclient/data-types/player';
import { clearMediaElementNode } from '@openwebclient/ui-kit/dom-utils';
import { DEFAULT_SUBTITLE_DIAGNOSTICS, LOADING_STATE, type PlayerViewState, type VideoPlayerHostLike } from '../constants.ts';
import { resetSkipForMediaLoad } from '../controllers/skipSegmentState.ts';

/** Merges partial `playerState` patches with resolved duration, stream text tracks, and autoplay defaults. */
export const mergeVideoPlayerState = (
  current: PlayerViewState,
  patch: Partial<PlayerViewState> | null | undefined,
  defaults: { autoplayNext: boolean; frameRate: number; resolvedDurationSec: number; streamTextTracks: ReadonlyArray<string> },
): PlayerViewState => {
  const merged: PlayerViewState = {
    ...current,
    ...(patch || {}),
    autoplayNext: patch && 'autoplayNext' in patch ? Boolean(patch.autoplayNext) : defaults.autoplayNext,
    frameRate: patch?.frameRate ?? defaults.frameRate,
  };
  if (defaults.resolvedDurationSec > 0 && !merged.isLive) merged.durationSec = defaults.resolvedDurationSec;
  if (defaults.streamTextTracks.length > 0) {
    merged.subtitleTracks = Array.from(new Set(['off', ...defaults.streamTextTracks, ...merged.subtitleTracks]));
  }
  return merged;
};

/** Reports a stream load failure in the player banner/overlay and returns `null` for callers. */
export const failVideoPlayerMediaLoad = (host: VideoPlayerHostLike, message: string): null => {
  host._clearStartupWatchdog?.();
  host._clearStartupWatchdog = null;

  host._errorMessage = message;
  host._autoplayBlocked = false;
  host._state = { ...host._state, status: PLAYBACK_STATUS.IDLE, loadingState: LOADING_STATE.IDLE, autoplayBlocked: false };
  host.updateView();
  return null;
};

/** Resets host playback state and skip segments before attaching a new media stream. */
export const resetHostForMediaLoad = (
  host: VideoPlayerHostLike,
  skipSegments: ReadonlyArray<SkipSegment>,
  autoSkipIntros?: boolean,
): void => {
  host._errorMessage = '';
  host._autoplayBlocked = false;
  host._clearStartupWatchdog?.();
  host._clearStartupWatchdog = null;
  host._hasMediaSource = true;
  host._resolvedMediaDurationSec = 0;

  host._liveStartPosSec = null;
  host._streamTextTracks = [];
  host._unbindTracks?.();
  host._unbindTracks = null;

  host._state = {
    ...host._state,
    status: PLAYBACK_STATUS.BUFFERING,
    positionSec: 0,
    durationSec: host._state.isLive ? host._state.durationSec : 0,
    audioTracks: [],
    subtitleTracks: ['off'],
    loadingState: LOADING_STATE.LOADING,
    autoplayBlocked: false,
    activeSkipSegment: null,
    ...(host._state.isLive ? { liveEdgeSec: null, seekableStartSec: null } : {}),
  };

  resetSkipForMediaLoad(host, skipSegments);
  if (typeof autoSkipIntros === 'boolean') host._autoSkipIntros = autoSkipIntros;
  host.updateView();
};

/** Resets media state, timers, adaptive drivers, and preview thumbnails on stop/disconnect. */
export const resetVideoPlayerHost = (
  host: VideoPlayerHostLike & {
    _subStatusTimer: ReturnType<typeof setTimeout> | null;
  },
): void => {
  if (host._subStatusTimer) {
    clearTimeout(host._subStatusTimer);
    host._subStatusTimer = null;
  }
  host._bifPreview.revoke();
  host._assBridge?.destroy();
  host._assBridge = null;

  host._unbindTracks?.();
  host._unbindTracks = null;
  host._clearStartupWatchdog?.();
  host._clearStartupWatchdog = null;

  host._cues = [];
  host._hasMediaSource = false;
  host._resolvedMediaDurationSec = 0;

  host._liveStartPosSec = null;
  host._streamTextTracks = [];
  host._subtitleFallbackActive = false;
  host._subtitleLoadError = null;
  host._subtitleDiag = DEFAULT_SUBTITLE_DIAGNOSTICS;

  host._skipSegments = [];
  host._skippedSegmentKeys?.clear();
  host._lastSkip = null;

  host._skipStatusText = '';
  host._playbackStatusText = '';
  host._skipItemId = host._state.item?.id ?? null;

  host._state = {
    ...host._state,
    status: PLAYBACK_STATUS.IDLE,
    positionSec: 0,
    durationSec: 0,
    audioTracks: [],
    subtitleTracks: ['off'],
    subtitleTrack: 'off',
    loadingState: LOADING_STATE.IDLE,
    activeSkipSegment: null,
    seekableStartSec: null,
  };

  if (host._els?.video) {
    try { clearMediaElementNode(host._els.video); } catch (err) { if (!err) return; }
  }
  if (host._els?.scrubPreview) host._els.scrubPreview.style.display = 'none';
  if (host._els?.scrubThumb) {
    host._els.scrubThumb.hidden = true;
    host._els.scrubThumb.style.display = 'none';
    host._els.scrubThumb.removeAttribute?.('src');
  }

  if (host._driver) {
    host._driver.destroy();
    host._driver = null;
  }
};
