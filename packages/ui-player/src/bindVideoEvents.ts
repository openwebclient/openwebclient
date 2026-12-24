import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import type { VideoPlayerHostLike } from './constants.ts';
import { setPlayerLoadingState } from './playerLoading.ts';
import { syncLiveSeekBounds } from './playerSeek.ts';

export function bindVideoEvents({
  host,
  video,
}: {
  host: VideoPlayerHostLike;
  video: HTMLVideoElement;
}): () => void {
  const skippedSegmentKeys = new Set<string>();
  let lastItemId = host._state.item?.id ?? null;

  function onTimeUpdate(): void {
    const currentItemId = host._state.item?.id ?? null;
    if (currentItemId !== lastItemId) {
      skippedSegmentKeys.clear();
      lastItemId = currentItemId;
    }

    const pos = video.currentTime || 0;
    if (host._state.isLive) syncLiveSeekBounds(host);
    if (host._state.isLive && pos > 0 && (host._liveStartPosSec === null || host._liveStartPosSec === undefined)) {
      host._liveStartPosSec = pos;
    }
    const dur =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : host._state.durationSec;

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

    emitComponentEvent(host, 'sbc-player-timeupdate', {
      positionSec: pos,
      durationSec: dur,
    });
  }

  function syncAuthoritativeDuration(): void {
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

  function onLoadedMetadata(): void {
    syncAuthoritativeDuration();
  }

  function onDurationChange(): void {
    syncAuthoritativeDuration();
  }

  function onCanPlay(): void {
    if ((host._state.loadingState ?? 'idle') === 'seeking') return;
    setPlayerLoadingState(host, 'idle');
  }

  function onSeeking(): void {
    if (host._state.status === 'ad-break' || host._state.status === 'ended') return;
    if ((host._state.loadingState ?? 'idle') === 'loading') return;
    setPlayerLoadingState(host, 'seeking');
  }

  function onSeeked(): void {
    const boundsChanged = syncLiveSeekBounds(host);
    setPlayerLoadingState(host, 'idle');
    if (boundsChanged) {
      host.updateTimeline();
      host.updateStatusAndButtons();
    }
  }

  function onPlay(): void {
    host._state = { ...host._state, status: 'playing' };
    host._qos = host._driver?.getQos?.() || host._qos;
    host.updateStatusAndButtons();
    host.updateQos();
  }

  function onPlaying(): void {
    host._state = { ...host._state, status: 'playing', loadingState: 'idle' };
    host._qos = host._driver?.getQos?.() || host._qos;
    host.updateStatusAndButtons();
    host.updateQos();
  }

  function onPause(): void {
    if (host._state.status !== 'ad-break') {
      host._state = { ...host._state, status: 'paused' };
      host.updateStatusAndButtons();
    }
  }

  function onEnded(): void {
    host._state = { ...host._state, status: 'ended', loadingState: 'idle' };
    host.updateStatusAndButtons();

    if (host._state.isLive) {
      emitComponentEvent(host, 'sbc-live-ended', {
        itemId: host._state.item?.id ?? null,
      });
    }
    emitComponentEvent(host, 'sbc-player-ended', {
      positionSec: host._state.positionSec,
      durationSec: host._state.durationSec,
      isLive: host._state.isLive,
      autoplayNext: Boolean(host._autoplayNext ?? host._state.autoplayNext),
    });
  }

  function onWaitingOrStalled(): void {
    if (host._state.status === 'ad-break' || host._state.status === 'ended') return;
    const currentLoading = host._state.loadingState ?? 'idle';
    const loadingState = currentLoading === 'loading' || currentLoading === 'seeking' ? currentLoading : 'buffering';
    host._state = { ...host._state, status: 'buffering', loadingState };
    host.updateStatusAndButtons();
  }

  function onError(): void {
    host._errorMessage =
      video.error?.message ||
      `Media decode error (code ${video.error?.code ?? 'unknown'})`;
    host._state = { ...host._state, loadingState: 'idle' };
    host.updateBanners();
    host.updateStatusAndButtons();
  }

  video.addEventListener('timeupdate', onTimeUpdate);
  video.addEventListener('loadedmetadata', onLoadedMetadata);
  video.addEventListener('durationchange', onDurationChange);
  video.addEventListener('canplay', onCanPlay);

  video.addEventListener('seeking', onSeeking);
  video.addEventListener('seeked', onSeeked);
  video.addEventListener('play', onPlay);
  video.addEventListener('playing', onPlaying);

  video.addEventListener('pause', onPause);

  video.addEventListener('waiting', onWaitingOrStalled);
  video.addEventListener('stalled', onWaitingOrStalled);
  video.addEventListener('ended', onEnded);
  video.addEventListener('error', onError);

  return function unbindVideoEvents(): void {
    video.removeEventListener('timeupdate', onTimeUpdate);
    video.removeEventListener('loadedmetadata', onLoadedMetadata);
    video.removeEventListener('durationchange', onDurationChange);
    video.removeEventListener('canplay', onCanPlay);

    video.removeEventListener('seeking', onSeeking);
    video.removeEventListener('seeked', onSeeked);
    video.removeEventListener('play', onPlay);
    video.removeEventListener('playing', onPlaying);

    video.removeEventListener('pause', onPause);

    video.removeEventListener('waiting', onWaitingOrStalled);
    video.removeEventListener('stalled', onWaitingOrStalled);
    video.removeEventListener('ended', onEnded);
    video.removeEventListener('error', onError);
  };
}
