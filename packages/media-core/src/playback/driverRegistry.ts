import type {
  PlayerDriverFactory,
  PlayerDriverLoadParams,
  PlayerDriverLoadResult,
  PlayerDriverPort,
  QosMetrics,
  ShakaModuleLike,
  VideoElementLike,
} from '@openwebclient/data-types';
import type { EventBus } from '@openwebclient/data-types/runtime';
import type { DeviceContext } from '@openwebclient/data-types/device';
import {
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  StreamLoadTimeoutError,
  isStreamLoadTimeoutError,
  withStreamLoadTimeout,
} from '@openwebclient/primitives/timeout';

export {
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  StreamLoadTimeoutError,
  isStreamLoadTimeoutError,
  withStreamLoadTimeout,
};

/** Structural options passed to a registered UI playback driver factory. */
export interface RegisteredVideoDriverOptions {
  videoElement?: VideoElementLike;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  shakaModule?: ShakaModuleLike | null;
  loadTimeoutMs?: number;
}

export type RegisteredVideoDriverFactory = PlayerDriverFactory<RegisteredVideoDriverOptions>;

/**
 * Zero-Shaka native HTML5 `<video>` fallback driver used when no adaptive driver
 * (`@openwebclient/media-shaka`) has registered at app startup.
 */
export const createNativeVideoDriver = (
  options: RegisteredVideoDriverOptions = {},
): PlayerDriverPort => {
  const maybeVideo = options.videoElement;
  if (!maybeVideo) throw new Error('createNativeVideoDriver requires a videoElement.');
  const video: VideoElementLike = maybeVideo;
  const defaultTimeoutMs = options.loadTimeoutMs ?? DEFAULT_STREAM_LOAD_TIMEOUT_MS;
  let startupTimeMs: number | null = null;

  const loadStream = async (params: PlayerDriverLoadParams): Promise<PlayerDriverLoadResult> => {
    const streamUrl = typeof params.streamUrl === 'string' ? params.streamUrl.trim() : '';
    if (!streamUrl) throw new Error('Cannot load empty streamUrl.');
    const timeoutMs = typeof params.loadTimeoutMs === 'number' ? params.loadTimeoutMs : defaultTimeoutMs;
    const t0 = Date.now();
    video.src = streamUrl;
    await withStreamLoadTimeout(Promise.resolve().then(() => { video.load?.(); }), timeoutMs);

    if (params.autoplay) await withStreamLoadTimeout(video.play?.() ?? Promise.resolve(), timeoutMs);
    startupTimeMs = Math.max(0, Date.now() - t0);
    return { activeEngine: 'native-html5', streamUrl, adapter: null };
  };

  return Object.freeze({
    getQos: (): QosMetrics => Object.freeze({
      startupTimeMs,
      rebufferCount: 0,
      rebufferDurationMs: 0,
      gapJumpCount: 0,
      activeEngine: 'native-html5',
    }),
    getActiveAdapter: () => null,
    setRate: (rate: number) => {
      video.playbackRate = Math.max(0.25, Math.min(4, Number(rate) || 1));
      return video.playbackRate;
    },
    seekTo: (sec: number) => {
      video.currentTime = Math.max(0, Number(sec) || 0);
      return video.currentTime;
    },
    selectAudioTrack: () => {},
    selectTextTrack: () => {},
    async requestPictureInPicture(): Promise<boolean> {
      if (typeof video.requestPictureInPicture !== 'function') return false;
      await video.requestPictureInPicture();
      return true;
    },
    loadStream,
    destroy: () => {
      video.pause?.();
      const removeAttr = Reflect.get(video, 'removeAttribute');
      if (typeof removeAttr === 'function') Reflect.apply(removeAttr, video, ['src']);
      else video.src = '';
      video.load?.();
    },
  });
};

let activeVideoDriverFactory: RegisteredVideoDriverFactory | null = null;

/** Registers the default adaptive video driver factory (`@openwebclient/media-shaka`). */
export const registerDefaultVideoDriver = (factory: RegisteredVideoDriverFactory): void => {
  activeVideoDriverFactory = factory;
};

/** Returns the registered adaptive video driver factory or the native HTML5 fallback. */
export const getDefaultVideoDriver = (): RegisteredVideoDriverFactory => {
  return activeVideoDriverFactory ?? createNativeVideoDriver;
};

/** Restores the driver registry back to the zero-Shaka native fallback (for tests). */
export const resetDefaultVideoDriver = (): void => {
  activeVideoDriverFactory = null;
};
