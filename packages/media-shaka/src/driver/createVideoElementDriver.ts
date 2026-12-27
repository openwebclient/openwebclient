import type { EventBus } from '@openwebclient/core/types';
import type { DeviceContext } from '@openwebclient/platform/types';
import type { ShakaModuleLike } from '../shaka/index.ts';
import type { DrmConfigInput, StreamAdapterLike, VideoElementLike } from '@openwebclient/media-core/types';
import { findBufferedGapJumpTarget } from './gapRecovery.ts';
import {
  attemptAutoplayWithFallback,
  createGapJumpGuard,
  createStallWatchdog,
  resetVideoElementPipeline,
  selectNativeVideoTextTrack,
  type AutoplayAttemptResult,
} from './playbackResilience.ts';
import { createQosTracker } from './qosTracker.ts';
import { attachStreamToVideo, type EngineFactoryFn } from './streamLoader.ts';
import { DEFAULT_STREAM_LOAD_TIMEOUT_MS } from './streamLoadTimeout.ts';

/** Dependency injection options configuring the HTML5/adaptive video element driver. */
export interface CreateVideoElementDriverOptions {
  videoElement?: VideoElementLike;
  deviceContext?: Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus | null;
  shakaModule?: ShakaModuleLike | null;
  shakaFactory?: EngineFactoryFn | null;
  dashFactory?: EngineFactoryFn | null;
  hlsFactory?: EngineFactoryFn | null;
  useShakaByDefault?: boolean;
  fallbackMutedAutoplay?: boolean;
  maxGapJumpsPerWindow?: number;
  stallTimeoutMs?: number; loadTimeoutMs?: number;
}

const DEFAULT_PROFILE = { maxBitrateKbps: 12000, bufferGoalSec: 20, gapJumpToleranceSec: 0.8, lowMemoryMode: false };

/** Creates a resilient HTML5/adaptive video element driver with gap-jump and stall recovery. */
export function createVideoElementDriver({
  videoElement,
  deviceContext = null,
  eventBus = null,
  shakaModule = null,
  shakaFactory = null,
  dashFactory = null,
  hlsFactory = null,
  useShakaByDefault = true,
  fallbackMutedAutoplay = false,
  maxGapJumpsPerWindow = 3,
  stallTimeoutMs = 0,
  loadTimeoutMs: defaultLoadTimeoutMs = DEFAULT_STREAM_LOAD_TIMEOUT_MS,
}: CreateVideoElementDriverOptions = {}) {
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

  function checkAndRecoverGap(): number | null {
    const target = findBufferedGapJumpTarget(video.buffered, video.currentTime || 0, profile.gapJumpToleranceSec);
    if (target === null || !gapGuard.allowJump()) return null;
    const from = video.currentTime || 0;
    video.currentTime = target;
    qosTracker.recordGapJump(from, target);
    return target;
  }

  const onPlaying = (): void => { stallWatchdog.clear(); gapGuard.reset(); qosTracker.recordPlaying(); };
  const onPause = (): void => stallWatchdog.clear();
  const onWaiting = (): void => {
    if (Reflect.get(video, 'seeking') === true) { stallWatchdog.arm(video.currentTime || 0); return; }
    if (checkAndRecoverGap() === null) { qosTracker.recordWaiting(); stallWatchdog.arm(video.currentTime || 0); }
  };
  const onTimeUpdate = (): void => {
    const nowSec = video.currentTime || 0;
    if (nowSec !== lastProgressTime) { lastProgressTime = nowSec; stallWatchdog.clear(); }
    eventBus?.emit('video:timeupdate', { currentTime: nowSec, duration: Number.isFinite(video.duration) ? video.duration : 0 });
  };

  for (const [ev, fn] of [['playing', onPlaying], ['waiting', onWaiting], ['stalled', onWaiting], ['pause', onPause], ['timeupdate', onTimeUpdate]] as const) {
    video.addEventListener?.(ev, fn);
  }

  async function loadStream({
    streamUrl = '',
    format = 'direct',
    drm = null,
    autoplay = true,
    loadTimeoutMs = defaultLoadTimeoutMs,
  }: {
    streamUrl?: string;
    format?: string;
    drm?: DrmConfigInput | null;
    autoplay?: boolean;
    loadTimeoutMs?: number;
  } = {}) {
    qosTracker.markLoadStart();
    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      await externalAdapter.destroy();
      externalAdapter = null;
    }
    const attached = await attachStreamToVideo({
      videoElement: video, streamUrl, format, drm, profile, eventBus,
      shakaModule, shakaFactory, dashFactory, hlsFactory, useShakaByDefault, loadTimeoutMs,
    });
    qosTracker.setActiveEngine(attached.activeEngine);
    externalAdapter = attached.adapter;

    let autoplayResult: AutoplayAttemptResult = { started: false, mutedFallback: false, blockedReason: null };
    if (autoplay) autoplayResult = await attemptAutoplayWithFallback(video, { eventBus, fallbackMutedAutoplay });
    return { activeEngine: attached.activeEngine, streamUrl, adapter: externalAdapter, autoplay: autoplayResult };
  }

  function destroy(): void {
    stallWatchdog.clear();
    gapGuard.reset();
    for (const [ev, fn] of [['playing', onPlaying], ['waiting', onWaiting], ['stalled', onWaiting], ['pause', onPause], ['timeupdate', onTimeUpdate]] as const) {
      video.removeEventListener?.(ev, fn);
    }
    if (externalAdapter && typeof externalAdapter.destroy === 'function') {
      void externalAdapter.destroy();
      externalAdapter = null;
    }
    resetVideoElementPipeline(video);
  }

  return Object.freeze({
    loadStream,
    checkAndRecoverGap,
    setRate: (rate: number) => { video.playbackRate = Math.max(0.5, Math.min(2, Number(rate) || 1)); return video.playbackRate; },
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
}
