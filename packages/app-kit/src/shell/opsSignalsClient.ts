import { createOpsSignalsClient, type OpsSignalsClient } from '@openwebclient/core/signals';
import { createRouteOpsSignalsBridge } from './routeOpsSignalsBridge.ts';

/** Options for creating a shared OpenClient `OpsSignalsClient` + route transition bridge. */
export interface AppOpsSignalsClientOptions {
  readonly app: string;
  readonly targetId: string;
  readonly batchSize?: number;
  readonly flushIntervalMs?: number;
  readonly endpointUrl?: string | null;
  readonly metaSelector?: string;
  readonly getMountedCount?: () => number;
  readonly getReclaimedCount?: () => number;
}

/** Combined `OpsSignalsClient` and deduplicated route-transition recorder handle. */
export interface AppOpsSignalsHandle {
  readonly opsSignals: OpsSignalsClient;
  readonly recordRoute: (routePath: string) => boolean;
}

const resolveEndpointUrl = (explicit: string | null | undefined, metaSelector: string): string | null => {
  if (explicit !== undefined) return explicit;
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  if (window.location.protocol !== 'https:') return null;
  const meta = document.querySelector<HTMLMetaElement>(metaSelector)?.content?.trim();
  return meta || null;
};

/** Initializes an `OpsSignalsClient` (HTTPS-gated) wired with `createRouteOpsSignalsBridge`. */
export const createAppOpsSignalsClient = (options: AppOpsSignalsClientOptions): AppOpsSignalsHandle => {
  const opsSignals = createOpsSignalsClient({
    app: options.app,
    targetId: options.targetId,
    batchSize: options.batchSize ?? 5,
    flushIntervalMs: options.flushIntervalMs ?? 8000,
    endpointUrl: resolveEndpointUrl(options.endpointUrl, options.metaSelector ?? 'meta[name="ops-signals-url"]'),
  });

  const bridge = createRouteOpsSignalsBridge({
    opsSignals,
    getMountedCount: options.getMountedCount ?? (() => 0),
    getReclaimedCount: options.getReclaimedCount ?? (() => 0),
  });

  return Object.freeze({
    opsSignals,
    recordRoute: bridge.recordRoute,
  });
};
