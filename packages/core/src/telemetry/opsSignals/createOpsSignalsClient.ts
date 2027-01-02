import { DEPLOYED_DEVICE } from '@openwebclient/data-types/device';
import { CLIENT_OPS_SIGNAL_KIND, type ClientOpsSignalKind } from './constants.ts';
import {
  attachOpsBrowserListeners,
  computeSessionSampled,
  readJsHeapUsedMb,
  resolveDefaultBeacon,
} from './helpers.ts';
import type {
  ClientMemoryMetrics,
  ClientOpsSignal,
  CreateOpsSignalsClientOptions,
  OpsSignalsClient,
  OpsSignalsClientSnapshot,
} from './types.ts';

/**
 * Creates a lightweight, zero-dependency, ad-blocker-proof telemetry client targeting
 * neutral `POST /v1/ops/signals` with a bounded ring buffer and clean `destroy()` teardown.
 */
export const createOpsSignalsClient = (options: CreateOpsSignalsClientOptions = {}): OpsSignalsClient => {
  const app = options.app ?? 'openclient-spa';
  const targetId = options.targetId ?? DEPLOYED_DEVICE.DESKTOP_WEB;
  const sessionId = options.sessionId ?? `ops-${Date.now().toString(36)}`;
  const endpointUrl = options.endpointUrl?.trim() || null;

  const maxQueueSize = Math.max(5, options.maxQueueSize ?? 50);
  const batchSize = Math.max(1, Math.min(maxQueueSize, options.batchSize ?? 15));
  const sampledIn = computeSessionSampled(sessionId, options.sampleRate ?? 1);

  const queue: ClientOpsSignal[] = [];
  const recent: ClientOpsSignal[] = [];
  const cleanups: Array<() => void> = [];
  let sentCount = 0;
  let droppedCount = 0;
  let destroyed = false;

  const canEmit = (kind: ClientOpsSignalKind): boolean => {
    if (destroyed || !sampledIn) return false;
    if (kind === CLIENT_OPS_SIGNAL_KIND.RUNTIME_ERROR) return true;
    return options.consentManager ? options.consentManager.canTrack('analytics') : true;
  };

  const flush = async (preferBeacon = false): Promise<number> => {
    if (queue.length === 0 || !endpointUrl) return 0;

    const batch = queue.splice(0, batchSize);
    const body = JSON.stringify({ app, targetId, sessionId, events: batch });

    try {
      const beacon = resolveDefaultBeacon(options.sendBeaconImpl);
      if (preferBeacon && beacon && beacon(endpointUrl, body)) {
        sentCount += batch.length;
        return batch.length;
      }

      const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
      if (fetchFn) {
        await fetchFn(endpointUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true });
        sentCount += batch.length;
        return batch.length;
      }
    } catch {
      droppedCount += batch.length;
    }
    return 0;
  };

  const record = (
    kind: ClientOpsSignalKind,
    name: string,
    detail: Omit<ClientOpsSignal, 'kind' | 'name' | 'timestamp'> = {},
  ): void => {
    if (!canEmit(kind)) return;

    const entry: ClientOpsSignal = Object.freeze({
      kind,
      name: String(name || kind).slice(0, 120),
      timestamp: Date.now(),
      targetId: detail.targetId ?? targetId,
      sessionId: detail.sessionId ?? sessionId,
      ...(detail.value !== undefined ? { value: detail.value } : {}),
      ...(detail.route !== undefined ? { route: detail.route } : {}),
      ...(detail.attrs !== undefined ? { attrs: detail.attrs } : {}),
    });

    if (queue.length >= maxQueueSize) {
      queue.shift();
      droppedCount += 1;
    }
    queue.push(entry);

    if (recent.length >= 20) recent.shift();
    recent.push(entry);

    if (endpointUrl && queue.length >= batchSize) void flush(false);
  };

  const intervalMs = options.flushIntervalMs ?? (endpointUrl ? 15_000 : 0);
  if (intervalMs > 0 && endpointUrl) {
    const id = setInterval(() => void flush(false), intervalMs);
    if (typeof id === 'object' && id !== null && 'unref' in id && typeof id.unref === 'function') id.unref();
    cleanups.push(() => clearInterval(id));
  }

  if (options.attachBrowserListeners !== false) {
    cleanups.push(
      attachOpsBrowserListeners(
        () => void flush(true),
        (msg) => record(CLIENT_OPS_SIGNAL_KIND.RUNTIME_ERROR, msg),
      ),
    );
  }

  return Object.freeze({
    record,
    recordRouteView: (route: string) => record(CLIENT_OPS_SIGNAL_KIND.ROUTE_VIEW, 'navigate', { route }),
    recordWebVital: (name: string, value: number, route?: string) =>
      record(CLIENT_OPS_SIGNAL_KIND.WEB_VITAL, name, { value, ...(route !== undefined ? { route } : {}) }),
    recordPlaybackQoe: (name: string, value: number, attrs?: Record<string, unknown>) =>
      record(CLIENT_OPS_SIGNAL_KIND.PLAYBACK_QOE, name, { value, ...(attrs !== undefined ? { attrs } : {}) }),
    recordError: (error: unknown, route?: string) =>
      record(CLIENT_OPS_SIGNAL_KIND.RUNTIME_ERROR, error instanceof Error ? error.message : String(error ?? 'error'), {
        ...(route !== undefined ? { route } : {}),
      }),
    recordMemorySnapshot: (metrics: ClientMemoryMetrics) =>
      record(CLIENT_OPS_SIGNAL_KIND.MEMORY_SNAPSHOT, 'residency', {
        attrs: {
          mountedComponents: metrics.mountedComponents,
          reclaimedRegions: metrics.reclaimedRegions,
          jsHeapUsedMb: metrics.jsHeapUsedMb !== undefined ? metrics.jsHeapUsedMb : readJsHeapUsedMb(),
        },
      }),
    flush,
    getSnapshot: (): OpsSignalsClientSnapshot =>
      Object.freeze({ sessionId, sampledIn, queuedCount: queue.length, sentCount, droppedCount, recentEvents: recent.slice() }),
    destroy: () => {
      if (destroyed) return;
      void flush(true);
      destroyed = true;
      while (cleanups.length > 0) cleanups.pop()?.();
      queue.length = 0;
    },
  });
};
