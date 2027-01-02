import {
  BusinessRestrictionErrorCodes,
  createBusinessRestrictionError,
} from '@openwebclient/core/errorManager/index';
import { PLAYER_EVENT } from '@openwebclient/data-types/player';
import { PLAYBACK_BUS_EVENT } from './playbackBusEvents.ts';
import type { EventBus, PluginInstallContext, Unsubscribe } from '@openwebclient/core/types';
import type {
  StreamKeepAlivePlugin,
  StreamKeepAlivePluginConfig,
  StreamLeaseResult,
} from './types.ts';

export type {
  StreamKeepAlivePlugin,
  StreamKeepAlivePluginConfig,
  StreamLeaseResult,
} from './types.ts';
const emitEvictionNotice = (
  bus: EventBus | null,
  errorManager: StreamKeepAlivePluginConfig['errorManager'],
  currentId: string,
  message: string,
  detail: Record<string, unknown>,
): void => {
  bus?.emit(PLAYER_EVENT.CONCURRENCY_LIMIT, { itemId: currentId, ...detail });
  bus?.emit(PLAYBACK_BUS_EVENT.EVICTED, { itemId: currentId, ...detail });
  errorManager?.report(
    createBusinessRestrictionError({
      code: BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED,
      message,
      routePath: `/watch/${currentId}`,
    }),
  );
};

export const createStreamKeepAlivePlugin = (config: StreamKeepAlivePluginConfig): StreamKeepAlivePlugin => {
  if (!config || typeof config.renewLease !== 'function') {
    throw new TypeError('createStreamKeepAlivePlugin: config must contain renewLease function');
  }

  const intervalMs = typeof config.intervalMs === 'number' && Number.isFinite(config.intervalMs) ? config.intervalMs : 30000;
  const targetWindow = config.windowRef ?? (typeof window !== 'undefined' ? window : null);

  let active = false;
  let evicted = false;
  let itemId: string | null = null;
  let sessionToken: string | null = null;

  let positionSec = 0;
  let renewalCount = 0;
  let timerId: ReturnType<typeof setInterval> | null = null;
  let activeBus: EventBus | null = null;
  let unsubscribers: Unsubscribe[] = [];

  const stopTimer = (): void => {
    if (timerId !== null) { clearInterval(timerId); timerId = null; }
  };

  const handleEviction = (currentId: string, message: string, detail: Record<string, unknown>): void => {
    evicted = true;
    active = false;
    stopTimer();
    emitEvictionNotice(activeBus, config.errorManager, currentId, message, detail);
  };

  const tick = async (): Promise<StreamLeaseResult | null> => {
    if (!active || !itemId || evicted) return null;
    try {
      const res = await config.renewLease({ itemId, sessionToken, positionSec });
      if (!res.ok || res.evicted) {
        handleEviction(itemId, res.reason || 'Concurrent stream limit reached on this account.', { ...res });
        return res;
      }
      renewalCount += 1;
      activeBus?.emit(PLAYBACK_BUS_EVENT.LEASE_RENEWED, { itemId, renewalCount, ...res });
      return res;
    } catch (error: unknown) {
      const rawStatus = error && typeof error === 'object' ? Reflect.get(error, 'status') : undefined;
      const status = typeof rawStatus === 'number' ? rawStatus : undefined;
      if (status === 409) handleEviction(itemId, 'Another device claimed your active stream slot.', { status: 409 });
      return { ok: false, evicted: status === 409 };
    }
  };

  const releaseNow = async (): Promise<void> => {
    stopTimer();
    if (!active || !itemId) return;

    const releasingId = itemId;
    const releasingToken = sessionToken;
    active = false;
    itemId = null;

    sessionToken = null;
    try {
      await config.releaseLease?.({ itemId: releasingId, sessionToken: releasingToken, positionSec });
      activeBus?.emit(PLAYBACK_BUS_EVENT.LEASE_RELEASED, { itemId: releasingId });
    } catch {
      /* rfc-allow RFC-001-NO-EMPTY-CATCH: Best-effort lease release on page unload */
      return;
    }
  };

  const handleUnload = (): void => { void releaseNow(); };

  const startLease = (ev: { itemId?: string; playbackInfo?: { sessionToken?: string } }): void => {
    if (!ev?.itemId) return;
    itemId = ev.itemId;
    sessionToken = ev.playbackInfo?.sessionToken ?? null;
    positionSec = 0;

    evicted = false;
    active = true;
    stopTimer();
    if (intervalMs > 0) {
      timerId = setInterval(() => { void tick(); }, intervalMs);
      if (typeof timerId === 'object' && 'unref' in timerId && typeof timerId.unref === 'function') timerId.unref();
    }
  };

  return Object.freeze({
    name: 'stream-keep-alive', tick, releaseNow,
    getLeaseState: () => ({ active, itemId, evicted, renewalCount }),
    install(context: PluginInstallContext = { eventBus: null, store: null }) {
      activeBus = context.eventBus;
      if (activeBus) {
        unsubscribers.push(
          activeBus.on<{ itemId?: string; playbackInfo?: { sessionToken?: string } }>(PLAYBACK_BUS_EVENT.LOADED, startLease),
          activeBus.on<{ positionSec?: number }>(PLAYBACK_BUS_EVENT.TIMEUPDATE, (ev) => {
            if (typeof ev?.positionSec === 'number') positionSec = ev.positionSec;
          }),
          activeBus.on(PLAYBACK_BUS_EVENT.STOPPED, () => { void releaseNow(); }),
          activeBus.on(PLAYBACK_BUS_EVENT.ENDED, () => { void releaseNow(); }),
        );
      }

      targetWindow?.addEventListener?.('beforeunload', handleUnload);
      targetWindow?.addEventListener?.('pagehide', handleUnload);
    },
    destroy() {
      void releaseNow();
      for (const unsub of unsubscribers) unsub();
      unsubscribers = [];
      targetWindow?.removeEventListener?.('beforeunload', handleUnload);
      targetWindow?.removeEventListener?.('pagehide', handleUnload);
    },
  });
};
