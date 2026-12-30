import type { VideoPlayerHostLike } from '../constants.ts';
import { syncPlayerAudioUi } from '../sync/playerAudioSync.ts';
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

export const bindVideoEvents = ({
  host,
  video,
}: {
  host: VideoPlayerHostLike;
  video: HTMLVideoElement;
}): () => void => {
  const skippedSegmentKeys = (): Set<string> => {
    host._skippedSegmentKeys ??= new Set<string>();
    return host._skippedSegmentKeys;
  };

  const onTimeUpdate = (): void => {
    handleVideoTimeUpdate(host, video, skippedSegmentKeys());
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

  const onPlay = (): void => {
    host._autoplayBlocked = false;
    host._state = { ...host._state, autoplayBlocked: false };
    handleVideoPlayState(host, 'playing', false);
  };
  const onPlaying = (): void => {
    host._autoplayBlocked = false;
    host._state = { ...host._state, autoplayBlocked: false };
    handleVideoPlayState(host, 'playing', true);
  };

  const onPause = (): void => {
    if (host._state.status !== 'ad-break') { host._state = { ...host._state, status: 'paused', loadingState: 'idle' }; host.updateStatusAndButtons(); }
  };
  const onWaiting = (): void => handleVideoBuffering(host);
  const onStalled = (): void => handleVideoBuffering(host, video, true);
  const onEnded = (): void => handleVideoEnded(host);

  const onError = (): void => handleVideoError(host, video);
  const onVolumeChange = (): void => {
    if (!video.muted) host._autoplayMuted = false;
    if (host._els) syncPlayerAudioUi(host, video, host._els);
  };

  const listeners: ReadonlyArray<readonly [string, () => void]> = [
    ['timeupdate', onTimeUpdate], ['loadedmetadata', onDuration], ['durationchange', onDuration],
    ['canplay', onCanPlay], ['seeking', onSeeking], ['seeked', onSeeked],
    ['play', onPlay], ['playing', onPlaying], ['pause', onPause],
    ['waiting', onWaiting], ['stalled', onStalled], ['ended', onEnded], ['error', onError],
    ['volumechange', onVolumeChange],
  ];
  for (const [ev, fn] of listeners) video.addEventListener(ev, fn);

  return (): void => {
    for (const [ev, fn] of listeners) video.removeEventListener(ev, fn);
  };
};
