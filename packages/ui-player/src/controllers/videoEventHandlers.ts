import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { setPlayerLoadingState } from '../sync/playerLoading.ts';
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
  if (host._state.isLive) syncLiveSeekBounds(host);
  if (host._state.isLive && pos > 0 && (host._liveStartPosSec === null || host._liveStartPosSec === undefined)) {
    host._liveStartPosSec = pos;
  }
  const skip = handleSkipTimeUpdate(host, video, skippedSegmentKeys);
  if (skip.autoSkipped) return;

  const activeSeg = skip.activeSkipSegment;
  const prevSeg = host._state.activeSkipSegment;
  host._state = { ...host._state, positionSec: skip.positionSec, durationSec: skip.durationSec, activeSkipSegment: activeSeg };
  host.updateTimeline();
  host.updateCaption();

  const activeChanged = Boolean(prevSeg) !== Boolean(activeSeg)
    || Boolean(prevSeg && activeSeg && skipSegmentKey(prevSeg) !== skipSegmentKey(activeSeg));
  if (activeChanged) host.updateStatusAndButtons();
  emitComponentEvent(host, 'sbc-player-timeupdate', { positionSec: skip.positionSec, durationSec: skip.durationSec });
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
  host._state = { ...host._state, status: 'ended', loadingState: 'idle' };
  host.updateStatusAndButtons();

  if (host._state.isLive) {
    emitComponentEvent(host, 'sbc-live-ended', { itemId: host._state.item?.id ?? null });
  }
  emitComponentEvent(host, 'sbc-player-ended', {
    positionSec: host._state.positionSec,
    durationSec: host._state.durationSec,
    isLive: host._state.isLive,
    autoplayNext: Boolean(host._autoplayNext ?? host._state.autoplayNext),
  });
};

export const handleVideoBuffering = (host: VideoPlayerHostLike): void => {
  if (host._state.status === 'ad-break' || host._state.status === 'ended') return;
  const currentLoading = host._state.loadingState ?? 'idle';
  const loadingState = currentLoading === 'loading' || currentLoading === 'seeking' ? currentLoading : 'buffering';
  host._state = { ...host._state, status: 'buffering', loadingState };
  host.updateStatusAndButtons();
};

export const handleVideoPlayState = (host: VideoPlayerHostLike, status: 'playing', clearLoading: boolean): void => {
  host._state = { ...host._state, status, ...(clearLoading ? { loadingState: 'idle' } : {}) };
  host._qos = host._driver?.getQos?.() || host._qos;
  host.updateStatusAndButtons();
  host.updateQos();
};

export const handleVideoError = (host: VideoPlayerHostLike, video: HTMLVideoElement): void => {
  host._errorMessage = video.error?.message || `Media decode error (code ${video.error?.code ?? 'unknown'})`;
  host._state = { ...host._state, status: 'idle', loadingState: 'idle' };
  host.updateBanners();
  host.updateStatusAndButtons();
};

export { setPlayerLoadingState };
