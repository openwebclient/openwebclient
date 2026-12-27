import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from '../constants.ts';
import { setPlayerLoadingState } from '../sync/playerLoading.ts';
import { syncLiveSeekBounds } from './playerSeek.ts';

/** Handles `timeupdate` skip-segment matching and position sync for `<video>`. */
export function handleVideoTimeUpdate(
  host: VideoPlayerHostLike,
  video: HTMLVideoElement,
  skippedSegmentKeys: Set<string>,
): void {
  const pos = video.currentTime || 0;
  if (host._state.isLive) syncLiveSeekBounds(host);
  if (host._state.isLive && pos > 0 && (host._liveStartPosSec === null || host._liveStartPosSec === undefined)) {
    host._liveStartPosSec = pos;
  }
  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : host._state.durationSec;

  const segments = host._skipSegments ?? [];
  const activeSeg = segments.find((s) => pos >= s.startSec && pos < s.endSec) ?? null;
  const segKey = activeSeg ? `${activeSeg.label}:${activeSeg.startSec}:${activeSeg.endSec}` : '';

  if (
    activeSeg &&
    host._autoSkipIntros &&
    activeSeg.label.toLowerCase().includes('intro') &&
    !skippedSegmentKeys.has(segKey)
  ) {
    skippedSegmentKeys.add(segKey);
    video.currentTime = activeSeg.endSec;
    host._state = { ...host._state, positionSec: activeSeg.endSec, durationSec: dur, activeSkipSegment: null };

    host.updateTimeline();
    host.updateStatusAndButtons();
    emitComponentEvent(host, 'sbc-auto-skip', { segment: activeSeg });
    return;
  }

  const prevSeg = host._state.activeSkipSegment;
  host._state = { ...host._state, positionSec: pos, durationSec: dur, activeSkipSegment: activeSeg };
  host.updateTimeline();
  host.updateCaption();
  if (prevSeg?.label !== activeSeg?.label || prevSeg?.startSec !== activeSeg?.startSec) {
    host.updateStatusAndButtons();
  }
  emitComponentEvent(host, 'sbc-player-timeupdate', { positionSec: pos, durationSec: dur });
}

/** Syncs authoritative `<video>.duration` and live DVR bounds into host state. */
export function syncAuthoritativeDuration(host: VideoPlayerHostLike, video: HTMLVideoElement): void {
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
}

export function handleVideoEnded(host: VideoPlayerHostLike): void {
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
}

export function handleVideoBuffering(host: VideoPlayerHostLike): void {
  if (host._state.status === 'ad-break' || host._state.status === 'ended') return;
  const currentLoading = host._state.loadingState ?? 'idle';
  const loadingState = currentLoading === 'loading' || currentLoading === 'seeking' ? currentLoading : 'buffering';
  host._state = { ...host._state, status: 'buffering', loadingState };
  host.updateStatusAndButtons();
}

export function handleVideoPlayState(host: VideoPlayerHostLike, status: 'playing', clearLoading: boolean): void {
  host._state = { ...host._state, status, ...(clearLoading ? { loadingState: 'idle' } : {}) };
  host._qos = host._driver?.getQos?.() || host._qos;
  host.updateStatusAndButtons();
  host.updateQos();
}

export function handleVideoError(host: VideoPlayerHostLike, video: HTMLVideoElement): void {
  host._errorMessage = video.error?.message || `Media decode error (code ${video.error?.code ?? 'unknown'})`;
  host._state = { ...host._state, loadingState: 'idle' };
  host.updateBanners();
  host.updateStatusAndButtons();
}

export { setPlayerLoadingState };
