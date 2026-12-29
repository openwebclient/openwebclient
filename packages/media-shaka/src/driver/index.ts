import { registerDefaultVideoDriver } from '@openwebclient/media-core/driverRegistry';
import {
  createVideoElementDriver as createNativeVideoElementDriver,
  type CreateVideoElementDriverOptions as NativeDriverOptions,
} from '@openwebclient/playback-driver-native';
import {
  createShakaStreamEngine,
  type ShakaModuleLike,
} from '@openwebclient/playback-driver-shaka';

/** Legacy `media-shaka` driver options preserving `shakaModule` and `useShakaByDefault`. */
export interface CreateVideoElementDriverOptions extends NativeDriverOptions {
  shakaModule?: ShakaModuleLike | null;
  useShakaByDefault?: boolean;
}

/** Creates a video element driver with optional default Shaka engine injection. */
export const createVideoElementDriver = ({
  shakaModule = null,
  useShakaByDefault = true,
  engines,
  shakaFactory = null,
  loadTimeoutMs,
  ...rest
}: CreateVideoElementDriverOptions = {}) => {
  const resolvedEngines = engines ?? (
    useShakaByDefault && typeof shakaFactory !== 'function'
      ? [createShakaStreamEngine({
          ...(shakaModule !== null ? { shakaModule } : {}),
          ...(loadTimeoutMs !== undefined ? { loadTimeoutMs } : {}),
        })]
      : undefined
  );
  return createNativeVideoElementDriver({
    ...rest,
    shakaFactory,
    ...(loadTimeoutMs !== undefined ? { loadTimeoutMs } : {}),
    ...(resolvedEngines !== undefined ? { engines: resolvedEngines } : {}),
  });
};

/** Registers `createVideoElementDriver` as the active playback driver for `<sbc-video-player>`. */
export const registerShakaVideoDriver = (): void => {
  registerDefaultVideoDriver(createVideoElementDriver);
};

export {
  createTizenAvPlayDriver,
  type TizenAvPlayApiLike,
  type TizenAvPlayDriver,
  type TizenAvPlayListener,
} from '@openwebclient/playback-driver-native';

export {
  findBufferedGapJumpTarget,
  type BufferedTimeRangesLike,
  NATIVE_HTML5_STREAM_ENGINE,
  createStreamEngineRegistry,
  isAdaptiveManifestUrl,
  type AdaptiveStreamEngine,
  type StreamEngineAttachContext,
  type StreamEngineRegistry,
  type StreamSourceDescriptor,
  attachStreamToVideo,
  type AttachStreamOptions,
  type EngineFactoryFn,
  attemptAutoplayWithFallback,
  createGapJumpGuard,
  createStallWatchdog,
  type AutoplayAttemptResult,
  type GapJumpGuard,
  type StallWatchdog,
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  StreamLoadTimeoutError,
  isStreamLoadTimeoutError,
  withStreamLoadTimeout,
} from '@openwebclient/playback-core';
