import { registerDefaultVideoDriver } from '@openwebclient/media-core/driverRegistry';
import { createVideoElementDriver } from './createVideoElementDriver.ts';

export {
  findBufferedGapJumpTarget,
  type BufferedTimeRangesLike,
} from './gapRecovery.ts';
export {
  createVideoElementDriver,
  type CreateVideoElementDriverOptions,
} from './createVideoElementDriver.ts';
export { createTizenAvPlayDriver } from './tizenAvPlayDriver.ts';

/** Registers `createVideoElementDriver` as the active playback driver for `<sbc-video-player>`. */
export function registerShakaVideoDriver(): void {
  registerDefaultVideoDriver(createVideoElementDriver);
}
export {
  NATIVE_HTML5_STREAM_ENGINE,
  createStreamEngineRegistry,
  isAdaptiveManifestUrl,
  type AdaptiveStreamEngine,
  type StreamEngineAttachContext,
  type StreamEngineRegistry,
  type StreamSourceDescriptor,
} from './streamEngineContract.ts';
export {
  attachStreamToVideo,
  type AttachStreamOptions,
  type EngineFactoryFn,
} from './streamLoader.ts';
export {
  attemptAutoplayWithFallback,
  createGapJumpGuard,
  createStallWatchdog,
  type AutoplayAttemptResult,
  type GapJumpGuard,
  type StallWatchdog,
} from './playbackResilience.ts';
export {
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  StreamLoadTimeoutError,
  isStreamLoadTimeoutError,
  withStreamLoadTimeout,
} from './streamLoadTimeout.ts';
export type {
  TizenAvPlayApiLike,
  TizenAvPlayDriver,
  TizenAvPlayListener,
} from './types.ts';
