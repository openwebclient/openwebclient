import type { EventBus } from '@openwebclient/data-types/runtime';
import { PLAYBACK_STATUS } from '@openwebclient/data-types/player';
import { LOADING_STATE, type VideoPlayerHostLike } from '../../constants.ts';
import { failVideoPlayerMediaLoad } from '../../sync/playerLifecycle.ts';
import { readVideoReadyState } from '../mediaDriverAdapter.ts';

const READY_EVENTS = ['loadeddata', 'canplay', 'playing', 'timeupdate', 'error'] as const;

/**
 * Arms a bounded startup watchdog when a stream attaches with `readyState < 2`,
 * surfacing an explicit Stream Unavailable / Retry state if media never buffers.
 */
export const armStartupBufferWatchdog = (
  host: VideoPlayerHostLike,
  video: HTMLVideoElement,
  timeoutMs: number,
): void => {
  host._clearStartupWatchdog?.();
  host._clearStartupWatchdog = null;

  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return;
  if (readVideoReadyState(video) >= 2) return;

  let timer: ReturnType<typeof setTimeout> | null = null;

  const cleanup = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    for (const ev of READY_EVENTS) video.removeEventListener?.(ev, onProgress);
    if (host._clearStartupWatchdog === cleanup) host._clearStartupWatchdog = null;
  };

  const onProgress = (): void => {
    if (readVideoReadyState(video) >= 2 || host._errorMessage) cleanup();
  };

  for (const ev of READY_EVENTS) video.addEventListener?.(ev, onProgress);
  timer = setTimeout(() => {
    cleanup();
    if (!host._hasMediaSource || host._errorMessage) return;
    if (readVideoReadyState(video) >= 2) return;
    failVideoPlayerMediaLoad(host, `Stream unavailable: timed out after ${timeoutMs} ms waiting for media to buffer.`);
  }, timeoutMs);

  host._clearStartupWatchdog = cleanup;
};

/** Subscribes to fatal `playback:error` EventBus notifications and surfaces Stream Unavailable UI. */
export const bindPlaybackErrorListener = (
  host: VideoPlayerHostLike,
  eventBus?: EventBus | null,
): (() => void) | null => {
  return eventBus?.on('playback:error', (payload: unknown) => {
    const msg =
      payload && typeof payload === 'object' && 'message' in payload && typeof payload.message === 'string' && payload.message.trim()
        ? payload.message.trim()
        : 'Stream playback failed.';
    failVideoPlayerMediaLoad(host, msg);
  }) ?? null;
};

/** Applies initial ready/autoplay state after `loadStream` resolves and arms startup watchdog if unbuffered. */
export const finalizeLoadedMediaState = (
  host: VideoPlayerHostLike,
  video: HTMLVideoElement,
  opts: { autoplay: boolean; blockedReason?: string | null; started?: boolean; loadTimeoutMs: number },
): void => {
  const ready = readVideoReadyState(video) >= 2;
  const blockedByPolicy = Boolean(opts.autoplay && opts.blockedReason);
  const autoplayBlocked = Boolean(opts.autoplay && (blockedByPolicy || (ready && (opts.started === false || video.paused))));

  host._autoplayBlocked = autoplayBlocked;
  if (autoplayBlocked) {
    host._state = { ...host._state, status: PLAYBACK_STATUS.PAUSED, loadingState: LOADING_STATE.IDLE, autoplayBlocked: true };
    return;
  }
  if (!opts.autoplay && ready && video.paused !== false) {
    host._state = { ...host._state, status: PLAYBACK_STATUS.PAUSED, loadingState: LOADING_STATE.IDLE, autoplayBlocked: false };
    return;
  }

  if (ready && !video.paused) {
    host._state = { ...host._state, status: PLAYBACK_STATUS.PLAYING, loadingState: LOADING_STATE.IDLE, autoplayBlocked: false };
    return;
  }
  if (!ready) armStartupBufferWatchdog(host, video, opts.loadTimeoutMs);
};
