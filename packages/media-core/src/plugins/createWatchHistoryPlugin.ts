import type { PluginInstallContext, Unsubscribe } from '@openwebclient/core/types';
import { PLAYBACK_BUS_EVENT } from './playbackBusEvents.ts';
import type {
  WatchHistoryPlugin,
  WatchHistoryPluginConfig,
  WatchProgressPayload,
} from './types.ts';

export type {
  WatchHistoryPlugin,
  WatchHistoryPluginConfig,
  WatchProgressPayload,
} from './types.ts';

const DEFAULT_CHECKPOINT_INTERVAL_MS = 30000;

export const createWatchHistoryPlugin = (config: WatchHistoryPluginConfig): WatchHistoryPlugin => {
  if (!config || typeof config.reportProgress !== 'function') {
    throw new TypeError('createWatchHistoryPlugin: config must contain reportProgress function');
  }

  const intervalMs =
    typeof config.intervalMs === 'number' && Number.isFinite(config.intervalMs)
      ? config.intervalMs
      : DEFAULT_CHECKPOINT_INTERVAL_MS;
  const targetWindow = config.windowRef ?? (typeof window !== 'undefined' ? window : null);

  let lastReportedSecond = -1;
  let latestPayload: WatchProgressPayload | null = null;
  let timerId: ReturnType<typeof setInterval> | null = null;
  let unloadSent = false;
  let unsubscribers: Unsubscribe[] = [];

  const submitProgress = async (payload: WatchProgressPayload | null | undefined): Promise<unknown> => {
    if (!payload || typeof payload !== 'object') {
      console.warn(new TypeError('setPlaybackProgress: action must include payload'));
      return null;
    }

    if (!payload.videoId) {
      console.warn(
        new TypeError(`setPlaybackProgress: payload must contain videoId, payload: ${JSON.stringify(payload)}`),
      );
      return null;
    }

    const checkpoint = payload.checkpoint;
    if (typeof checkpoint !== 'number' || !Number.isFinite(checkpoint)) {
      console.warn(
        new TypeError(`setPlaybackProgress: checkpoint must be a finite number, payload: ${JSON.stringify(payload)}`),
      );
      return null;
    }

    const flooredSecond = Math.floor(checkpoint);
    if (flooredSecond <= 0 || flooredSecond === lastReportedSecond) return null;
    lastReportedSecond = flooredSecond;

    try {
      return await config.reportProgress({
        videoId: payload.videoId,
        checkpointSec: flooredSecond,
        ...(payload.durationSec !== undefined ? { durationSec: payload.durationSec } : {}),
        ...(payload.audioLocale !== undefined ? { audioLocale: payload.audioLocale } : {}),
      });
    } catch (error: unknown) {
      console.warn(`Unable to persist playback progress for video ${payload.videoId}:`, error);
      return null;
    }
  };

  const handleUnloadFlush = (): void => {
    if (unloadSent || !latestPayload) return;
    unloadSent = true;
    void submitProgress(latestPayload);
  };

  return Object.freeze({
    name: 'watch-history',
    submitProgress,

    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      const { eventBus } = context;
      if (eventBus) {
        unsubscribers.push(
          eventBus.on<{ itemId?: string; videoId?: string; positionSec?: number; currentTime?: number; durationSec?: number; audioLocale?: string }>(
            PLAYBACK_BUS_EVENT.TIMEUPDATE,
            (ev) => {
              const videoId = ev?.itemId ?? ev?.videoId;
              const evCheckpoint = ev?.positionSec ?? ev?.currentTime;
              latestPayload = {
                ...(videoId !== undefined ? { videoId } : {}),
                ...(evCheckpoint !== undefined ? { checkpoint: evCheckpoint } : {}),
                ...(ev?.durationSec !== undefined ? { durationSec: ev.durationSec } : {}),
                ...(ev?.audioLocale !== undefined ? { audioLocale: ev.audioLocale } : {}),
              };
            },
          ),
          eventBus.on<{ itemId?: string; videoId?: string; durationSec?: number; positionSec?: number }>(
            PLAYBACK_BUS_EVENT.ENDED,
            (ev) => {
              const videoId = ev?.itemId ?? ev?.videoId;
              const endCheckpoint = ev?.durationSec ?? ev?.positionSec;
              void submitProgress({
                ...(videoId !== undefined ? { videoId } : {}),
                ...(endCheckpoint !== undefined ? { checkpoint: endCheckpoint } : {}),
                ...(ev?.durationSec !== undefined ? { durationSec: ev.durationSec } : {}),
              });
            },
          ),
        );
      }

      if (intervalMs > 0) {
        timerId = setInterval(() => {
          if (latestPayload) void submitProgress(latestPayload);
        }, intervalMs);
        if (typeof timerId === 'object' && 'unref' in timerId && typeof timerId.unref === 'function') {
          timerId.unref();
        }
      }

      if (targetWindow?.addEventListener) {
        targetWindow.addEventListener('beforeunload', handleUnloadFlush);
        targetWindow.addEventListener('pagehide', handleUnloadFlush);
      }
    },

    destroy() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }

      for (const unsub of unsubscribers) {
        if (typeof unsub === 'function') unsub();
      }
      unsubscribers = [];

      if (targetWindow?.removeEventListener) {
        targetWindow.removeEventListener('beforeunload', handleUnloadFlush);
        targetWindow.removeEventListener('pagehide', handleUnloadFlush);
      }
    },
  });
};
