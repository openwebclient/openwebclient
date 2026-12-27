import type { ConsentManager } from '#core/consentManager';

/** Categories accepted by the Option B `/v1/ops/signals` backend endpoint. */
export type ClientOpsSignalKind =
  | 'web_vital'
  | 'playback_qoe'
  | 'route_view'
  | 'runtime_error'
  | 'memory_snapshot'
  | 'custom';

/** Single ad-blocker-proof operational signal emitted by a client app. */
export interface ClientOpsSignal {
  readonly kind: ClientOpsSignalKind;
  readonly name: string;
  readonly timestamp: number;
  readonly value?: number;
  readonly route?: string;
  readonly targetId?: string;
  readonly sessionId?: string;
  readonly attrs?: Readonly<Record<string, unknown>>;
}

/** Memory residency metrics attached to `memory_snapshot` signals. */
export interface ClientMemoryMetrics {
  readonly mountedComponents: number;
  readonly reclaimedRegions: number;
  readonly jsHeapUsedMb?: number | null;
}

/** Diagnostic snapshot exposed for Developer Telemetry drawers and tests. */
export interface OpsSignalsClientSnapshot {
  readonly sessionId: string;
  readonly sampledIn: boolean;
  readonly queuedCount: number;
  readonly sentCount: number;
  readonly droppedCount: number;
  readonly recentEvents: ReadonlyArray<ClientOpsSignal>;
}

/** Configuration for `createOpsSignalsClient` (zero-dependency, memory-bounded, ad-blocker-proof). */
export interface CreateOpsSignalsClientOptions {
  /** Neutral ingest endpoint (e.g. `https://api.example.com/v1/ops/signals`). Omit for local-only mode. */
  endpointUrl?: string | null;
  app?: string;
  targetId?: string;
  sessionId?: string;
  sampleRate?: number;
  maxQueueSize?: number;
  batchSize?: number;
  flushIntervalMs?: number;
  consentManager?: ConsentManager | null;
  sendBeaconImpl?: (url: string, data: string) => boolean;
  fetchImpl?: (url: string, init: RequestInit) => Promise<unknown>;
  attachBrowserListeners?: boolean;
}

/** Client-side operational signals collector with bounded ring buffer and deterministic teardown. */
export interface OpsSignalsClient {
  record(kind: ClientOpsSignalKind, name: string, detail?: Omit<ClientOpsSignal, 'kind' | 'name' | 'timestamp'>): void;
  recordRouteView(route: string): void;
  recordWebVital(name: string, value: number, route?: string): void;
  recordPlaybackQoe(name: string, value: number, attrs?: Record<string, unknown>): void;
  recordError(error: unknown, route?: string): void;
  recordMemorySnapshot(metrics: ClientMemoryMetrics): void;
  flush(preferBeacon?: boolean): Promise<number>;
  getSnapshot(): OpsSignalsClientSnapshot;
  destroy(): void;
}
