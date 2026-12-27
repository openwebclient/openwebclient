import type { VideoPlayerHostLike } from '../constants.ts';
import { syncLiveSeekBounds } from './playerSeek.ts';
import {
  handleVideoBuffering,
  handleVideoEnded,
  handleVideoError,
  handleVideoPlayState,
  handleVideoTimeUpdate,
  setPlayerLoadingState,
  syncAuthoritativeDuration,
} from './videoEventHandlers.ts';

export function bindVideoEvents({
  host,
  video,
}: {
  host: VideoPlayerHostLike;
  video: HTMLVideoElement;
}): () => void {
  const skippedSegmentKeys = new Set<string>();
  let lastItemId = host._state.item?.id ?? null;

  const onTimeUpdate = (): void => {
    const currentItemId = host._state.item?.id ?? null;
    if (currentItemId !== lastItemId) { skippedSegmentKeys.clear(); lastItemId = currentItemId; }
    handleVideoTimeUpdate(host, video, skippedSegmentKeys);
  };
  const onDuration = (): void => syncAuthoritativeDuration(host, video);
  const onCanPlay = (): void => { if ((host._state.loadingState ?? 'idle') !== 'seeking') setPlayerLoadingState(host, 'idle'); };

  const onSeeking = (): void => {
    if (host._state.status === 'ad-break' || host._state.status === 'ended') return;
    if ((host._state.loadingState ?? 'idle') !== 'loading') setPlayerLoadingState(host, 'seeking');
  };
  const onSeeked = (): void => {
    const boundsChanged = syncLiveSeekBounds(host);
    setPlayerLoadingState(host, 'idle');
    if (boundsChanged) { host.updateTimeline(); host.updateStatusAndButtons(); }
  };
  const onPlay = (): void => handleVideoPlayState(host, 'playing', false);
  const onPlaying = (): void => handleVideoPlayState(host, 'playing', true);

  const onPause = (): void => {
    if (host._state.status !== 'ad-break') { host._state = { ...host._state, status: 'paused' }; host.updateStatusAndButtons(); }
  };
  const onWaiting = (): void => handleVideoBuffering(host);
  const onEnded = (): void => handleVideoEnded(host);

  const onError = (): void => handleVideoError(host, video);

  const listeners: ReadonlyArray<readonly [string, () => void]> = [
    ['timeupdate', onTimeUpdate], ['loadedmetadata', onDuration], ['durationchange', onDuration],
    ['canplay', onCanPlay], ['seeking', onSeeking], ['seeked', onSeeked],
    ['play', onPlay], ['playing', onPlaying], ['pause', onPause],
    ['waiting', onWaiting], ['stalled', onWaiting], ['ended', onEnded], ['error', onError],
  ];
  for (const [ev, fn] of listeners) video.addEventListener(ev, fn);

  return function unbindVideoEvents(): void {
    for (const [ev, fn] of listeners) video.removeEventListener(ev, fn);
  };
}
