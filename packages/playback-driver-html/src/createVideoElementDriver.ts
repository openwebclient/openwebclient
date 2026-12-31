import type { EventBus } from '@openwebclient/data-types/runtime';
import type { DeviceContext } from '@openwebclient/data-types/device';
import type { DrmConfigInput, StreamAdapterLike, VideoElementLike } from '@openwebclient/data-types/player';
import {
  attachStreamToVideo,
  attemptAutoplayWithFallback,
  createGapJumpGuard,
  createQosTracker,
  createStallWatchdog,
  DEFAULT_STREAM_LOAD_TIMEOUT_MS,
  findBufferedGapJumpTarget,
  resetVideoElementPipeline,
  selectNativeVideoTextTrack,
  type AdaptiveStreamEngine,
  type AutoplayAttemptResult,
  type EngineFactoryFn,
} from '@openwebclient/playback-core';
import { emitVideoErrorEvent } from './videoErrorHandler.ts';
/** Dependency injection options configuring the HTML5/adaptive video element driver. */
export interface CreateVideoElementDriverOptions {
  videoElement?: VideoElementLike;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  engines?: ReadonlyArray<AdaptiveStreamEngine>;
  shakaFactory?: EngineFactoryFn | null;
  dashFactory?: EngineFactoryFn | null;
  hlsFactory?: EngineFactoryFn | null;
  fallbackMutedAutoplay?: boolean;
  maxGapJumpsPerWindow?: number;
  stallTimeoutMs?: number; loadTimeoutMs?: number;
}

const DEFAULT_PROFILE = { maxBitrateKbps: 12000, bufferGoalSec: 20, gapJumpToleranceSec: 0.8, lowMemoryMode: false };
/** Creates a resilient HTML5/adaptive video element driver with gap-jump and stall recovery. */
export const createVideoElementDriver = ({
  videoElement,
  deviceContext = null,
  eventBus = null,
  engines,
  shakaFactory = null,
  dashFactory = null,
  hlsFactory = null,
  fallbackMutedAutoplay = false,
  maxGapJumpsPerWindow = 3,
  stallTimeoutMs = 0,
  loadTimeoutMs: defaultLoadTimeoutMs = DEFAULT_STREAM_LOAD_TIMEOUT_MS,
}: CreateVideoElementDriverOptions = {}) => {
  if (!videoElement) throw new Error('createVideoElementDriver requires a videoElement.');
  const video = videoElement;
  const profile = deviceContext?.playbackProfile || DEFAULT_PROFILE;

  const qosTracker = createQosTracker({ eventBus });
  const gapGuard = createGapJumpGuard({ maxJumps: maxGapJumpsPerWindow });
  const stallWatchdog = createStallWatchdog({
    timeoutMs: stallTimeoutMs,
    onStallTimeout: (stalledAtSec) => eventBus?.emit('video:stall-timeout', { stalledAtSec }),
  });

  let externalAdapter: StreamAdapterLike | null = null;
  let lastProgressTime = -1;
  let hasStartedPlaying = false;
  let currentStreamUrl = '';
  let currentFormat = 'direct';

  const checkAndRecoverGap = (): number | null => {
    const target = findBufferedGapJumpTarget(video.buffered, video.currentTime || 0, profile.gapJumpToleranceSec);
    if (target === null || !gapGuard.allowJump()) return null;
    const from = video.currentTime || 0;
    video.currentTime = target;
    qosTracker.recordGapJump(from, target);
    return target;
  };

  const onPlaying = (): void => { hasStartedPlaying = true; stallWatchdog.clear(); gapGuard.reset(); qosTracker.recordPlaying(); };
  const onPause = (): void => stallWatchdog.clear();
  const onError = (): void => {
    stallWatchdog.clear();
    emitVideoErrorEvent(eventBus, video, { isStartup: !hasStartedPlaying, streamUrl: currentStreamUrl, format: currentFormat });
  };

  const onWaiting = (): void => {
    if (Reflect.get(video, 'seeking') === true) { stallWatchdog.arm(video.currentTime || 0); return; }
    if (checkAndRecoverGap() === null) { qosTracker.recordWaiting(); stallWatchdog.arm(video.currentTime || 0); }
  };
  const onTimeUpdate = (): void => {
    const nowSec = video.currentTime || 0;
    if (nowSec !== lastProgressTime) { lastProgressTime = nowSec; stallWatchdog.clear(); }
    eventBus?.emit('video:timeupdate', { currentTime: nowSec, duration: Number.isFinite(video.duration) ? video.duration : 0 });
  };

  for (const [ev, fn] of [['playing', onPlaying], ['waiting', onWaiting], ['stalled', onWaiting], ['pause', onPause], ['timeupdate', onTimeUpdate], ['error', onError]] as const) video.addEventListener?.(ev, fn);

  const loadStream = async ({
    streamUrl = '', format = 'direct', drm = null, autoplay = true, loadTimeoutMs = defaultLoadTimeoutMs,
  }: { streamUrl?: string; format?: string; drm?: DrmConfigInput | null; autoplay?: boolean; loadTimeoutMs?: number } = {}) => {
    hasStartedPlaying = false;
    currentStreamUrl = streamUrl;
    currentFormat = format;
    qosTracker.markLoadStart();
    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      await externalAdapter.destroy();
      externalAdapter = null;
    }

    const attached = await attachStreamToVideo({
      videoElement: video, streamUrl, format, drm, profile, eventBus,
      ...(engines !== undefined ? { engines } : {}),
      shakaFactory, dashFactory, hlsFactory, loadTimeoutMs,
    });
    qosTracker.setActiveEngine(attached.activeEngine);
    externalAdapter = attached.adapter;

    let autoplayResult: AutoplayAttemptResult = { started: false, mutedFallback: false, blockedReason: null };
    if (autoplay) autoplayResult = await attemptAutoplayWithFallback(video, { eventBus, fallbackMutedAutoplay });
    return { activeEngine: attached.activeEngine, streamUrl, adapter: externalAdapter, autoplay: autoplayResult };
  };

  const destroy = (): void => {
    stallWatchdog.clear();
    gapGuard.reset();
    for (const [ev, fn] of [['playing', onPlaying], ['waiting', onWaiting], ['stalled', onWaiting], ['pause', onPause], ['timeupdate', onTimeUpdate], ['error', onError]] as const) video.removeEventListener?.(ev, fn);
    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      void externalAdapter.destroy();
      externalAdapter = null;
    }
    resetVideoElementPipeline(video);
  };

  return Object.freeze({
    loadStream,
    checkAndRecoverGap,
    setRate: (rate: number) => { video.playbackRate = Math.max(0.25, Math.min(4, Number(rate) || 1)); return video.playbackRate; },
    seekTo: (sec: number) => { video.currentTime = Math.max(0, Number(sec) || 0); return video.currentTime; },
    selectAudioTrack: (lang: string) => externalAdapter?.selectAudioLanguage?.(lang),
    selectTextTrack: (lang: string) => {
      if (externalAdapter?.selectTextTrack) externalAdapter.selectTextTrack(lang);
      else selectNativeVideoTextTrack(video, lang);
    },
    getActiveAdapter: () => externalAdapter,
    async requestPictureInPicture(): Promise<boolean> {
      if (typeof video.requestPictureInPicture !== 'function') return false;
      await video.requestPictureInPicture();
      return true;
    },
    getQos: qosTracker.snapshot,
    destroy,
  });
};
