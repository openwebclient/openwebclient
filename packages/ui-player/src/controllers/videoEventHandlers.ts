import { PLAYBACK_STATUS } from '@openwebclient/data-types/player';
import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { LOADING_STATE, type VideoPlayerHostLike } from '../constants.ts';
import { failVideoPlayerMediaLoad } from '../sync/playerLifecycle.ts';
import { setPlayerLoadingState } from '../sync/playerLoading.ts';
import { PLAYER_DOM_EVENT } from '../playerProtocol.ts';
import { syncLiveSeekBounds } from './playerSeek.ts';
import { handleSkipTimeUpdate } from './skipSegmentController.ts';
import { skipSegmentKey } from '../sync/skipSegments.ts';

/** Handles `timeupdate` skip-segment matching and position sync for `<video>`. */
export const handleVideoTimeUpdate = (
  host: VideoPlayerHostLike,
  video: HTMLVideoElement,
  skippedSegmentKeys: Set<string>,
): void => {
  const pos = video.currentTime || 0;
  const prevPos = host._state.positionSec ?? 0;
  if (host._state.isLive) syncLiveSeekBounds(host);
  if (host._state.isLive && pos > 0 && (host._liveStartPosSec === null || host._liveStartPosSec === undefined)) {
    host._liveStartPosSec = pos;
  }
  const skip = handleSkipTimeUpdate(host, video, skippedSegmentKeys);
  if (skip.autoSkipped) return;

  const activeSeg = skip.activeSkipSegment;
  const prevSeg = host._state.activeSkipSegment;
  const isActivelyPlaying = !video.paused && !video.ended && ((video.readyState ?? 0) >= 3 || pos > prevPos);
  const shouldClearBuffering = isActivelyPlaying
    && (host._state.status === PLAYBACK_STATUS.BUFFERING || (host._state.loadingState ?? LOADING_STATE.IDLE) !== LOADING_STATE.IDLE);

  host._state = {
    ...host._state,
    positionSec: skip.positionSec,
    durationSec: skip.durationSec,
    activeSkipSegment: activeSeg,
    ...(shouldClearBuffering
      ? {
          loadingState: LOADING_STATE.IDLE,
          ...(host._state.status === PLAYBACK_STATUS.BUFFERING ? { status: PLAYBACK_STATUS.PLAYING } : {}),
        }
      : {}),
  };
  host.updateTimeline();
  host.updateCaption();

  const activeChanged = Boolean(prevSeg) !== Boolean(activeSeg)
    || Boolean(prevSeg && activeSeg && skipSegmentKey(prevSeg) !== skipSegmentKey(activeSeg));
  if (activeChanged || shouldClearBuffering) host.updateStatusAndButtons();
  emitComponentEvent(host, PLAYER_DOM_EVENT.TIMEUPDATE, { positionSec: skip.positionSec, durationSec: skip.durationSec });
};

/** Syncs authoritative `<video>.duration` and live DVR bounds into host state. */
export const syncAuthoritativeDuration = (host: VideoPlayerHostLike, video: HTMLVideoElement): void => {
  const liveBoundsChanged = syncLiveSeekBounds(host);
  const hasFiniteDuration = Number.isFinite(video.duration) && video.duration > 0;
  if (hasFiniteDuration) {
    host._hasMediaSource = true;
    host._resolvedMediaDurationSec = video.duration;
    host._state = { ...host._state, durationSec: video.duration };
  }
  if (hasFiniteDuration || liveBoundsChanged) {
    host.updateTimeline();
    host.updateStatusAndButtons();
  }
};

export const handleVideoEnded = (host: VideoPlayerHostLike): void => {
  host._state = { ...host._state, status: PLAYBACK_STATUS.ENDED, loadingState: LOADING_STATE.IDLE };
  host.updateStatusAndButtons();

  if (host._state.isLive) {
    emitComponentEvent(host, PLAYER_DOM_EVENT.LIVE_ENDED, { itemId: host._state.item?.id ?? null });
  }
  emitComponentEvent(host, PLAYER_DOM_EVENT.ENDED, {
    positionSec: host._state.positionSec,
    durationSec: host._state.durationSec,
    isLive: host._state.isLive,
    autoplayNext: Boolean(host._autoplayNext ?? host._state.autoplayNext),
  });
};

export const handleVideoBuffering = (
  host: VideoPlayerHostLike,
  video?: Pick<HTMLVideoElement, 'paused' | 'readyState'>,
  isStalled = false,
): void => {
  if (host._state.status === PLAYBACK_STATUS.AD_BREAK || host._state.status === PLAYBACK_STATUS.ENDED) return;
  if (isStalled && video && !video.paused && (video.readyState ?? 0) >= 3) return;
  const currentLoading = host._state.loadingState ?? LOADING_STATE.IDLE;
  const loadingState = currentLoading === LOADING_STATE.LOADING || currentLoading === LOADING_STATE.SEEKING
    ? currentLoading
    : LOADING_STATE.BUFFERING;
  host._state = { ...host._state, status: PLAYBACK_STATUS.BUFFERING, loadingState };
  host.updateStatusAndButtons();
};

export const handleVideoPlayState = (
  host: VideoPlayerHostLike,
  status: typeof PLAYBACK_STATUS.PLAYING,
  clearLoading: boolean,
): void => {
  host._state = { ...host._state, status, ...(clearLoading ? { loadingState: LOADING_STATE.IDLE } : {}) };
  host._qos = host._driver?.getQos?.() || host._qos;
  host.updateStatusAndButtons();
  host.updateQos();
};

export const handleVideoError = (host: VideoPlayerHostLike, video: HTMLVideoElement): void => {
  const message = video.error?.message || `Media decode error (code ${video.error?.code ?? 'unknown'})`;
  failVideoPlayerMediaLoad(host, message);
};

export { setPlayerLoadingState };
