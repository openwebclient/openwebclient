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
import type { DeviceContext } from '@openwebclient/platform/types';

/** Default bounded startup budget for stream attachment and adaptive manifest loading. */
export const DEFAULT_STREAM_LOAD_TIMEOUT_MS = 20_000;

/** Error raised when stream attachment or adaptive loading exceeds its bounded timeout. */
export class StreamLoadTimeoutError extends Error {
  readonly timeoutMs: number;

  constructor(timeoutMs: number) {
    super(`Stream load timed out after ${timeoutMs} ms.`);
    this.name = 'StreamLoadTimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

/** Identifies timeout failures so fallback registries rethrow instead of masking them. */
export const isStreamLoadTimeoutError = (error: unknown): error is StreamLoadTimeoutError => {
  return (
    error instanceof StreamLoadTimeoutError ||
    (error instanceof Error && error.name === 'StreamLoadTimeoutError')
  );
};

/**
 * Bounds a stream operation that must settle before playback can start.
 * Non-finite or non-positive timeouts disable the timer; timers clear on settle.
 */
export const withStreamLoadTimeout = <T>(task: Promise<T>, timeoutMs: number): Promise<T> => {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return task;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new StreamLoadTimeoutError(timeoutMs)), timeoutMs);
    task.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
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
      video.src = '';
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
