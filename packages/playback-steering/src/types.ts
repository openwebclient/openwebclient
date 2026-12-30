/** Minimal event emitter contract compatible with `@openwebclient/core` `EventBus` or custom telemetry sinks. */
export interface SteeringEventBus {
  emit(type: string, detail?: unknown): unknown;
}

/** Parsed HLS `#EXT-X-CONTENT-STEERING` or DASH `<ContentSteering>` directive. */
export interface ContentSteeringDirective {
  readonly serverUri: string;
  readonly defaultPathwayId: string | null;
  readonly queryBeforeStart: boolean;
}

/** Parsed CTA-5006 Common Media Server Data (`CMSD-Static` / `CMSD-Dynamic`) telemetry hints. */
export interface CmsdServerHints {
  readonly encodedBitrateKbps?: number;
  readonly estimatedThroughputKbps?: number;
  readonly maxSuggestedBitrateKbps?: number;
  readonly responseDelayMs?: number;
  readonly rttMs?: number;
  readonly deadlineMs?: number;
  readonly cacheHit?: boolean;
}

/** Single CDN pathway endpoint registered with the Multi-CDN steering engine. */
export interface CdnPathwayConfig {
  readonly id: string;
  readonly baseUrl: string;
  readonly priority?: number;
}

/** Rolling per-CDN health metrics tracked in real time for failover scoring. */
export interface CdnPathwayHealth {
  readonly id: string;
  readonly baseUrl: string;
  readonly requests: number;
  readonly errors: number;
  readonly errorRate: number;
  readonly avgTtfbMs: number;
  readonly ewmaThroughputKbps: number;
  readonly stallCount: number;
  readonly healthScore: number;
  readonly penalizedUntilMs: number;
}

/** Single `PATHWAY-CLONING` entry from a Content Steering manifest (`VERSION: 1`). */
export interface PathwayCloningEntry {
  readonly 'BASE-ID': string;
  readonly ID: string;
  readonly 'URI-REPLACEMENT'?: {
    readonly HOST?: string;
  };
}

/** Response payload matching HLS/DASH Content Steering Server JSON (`VERSION: 1`). */
export interface SteeringManifestResponse {
  readonly VERSION: number;
  readonly TTL?: number;
  readonly 'RELOAD-URI'?: string;
  readonly 'PATHWAY-PRIORITY': readonly string[];
  readonly 'PATHWAY-CLONING'?: readonly PathwayCloningEntry[];
}

/** Normalized steering manifest fields extracted by `parseSteeringManifestJson`. */
export interface ParsedSteeringManifest {
  readonly priority: string[];
  readonly reloadUri?: string;
  readonly ttlSeconds?: number;
  readonly cloning?: readonly PathwayCloningEntry[];
}

/** Configuration contract for `createMultiCdnSteeringEngine`. */
export interface MultiCdnSteeringOptions {
  readonly pathways: readonly CdnPathwayConfig[];
  readonly steeringServerUrl?: string | null;
  readonly cooldownMs?: number;
  readonly errorThresholdRate?: number;
  readonly consecutiveErrorFailover?: number;
  readonly fetchImpl?: (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;
  readonly eventBus?: SteeringEventBus | null;
  readonly now?: () => number;
}

/** Mutable internal pathway metrics tracked by `createMultiCdnSteeringEngine`. */
export interface MutablePathwayState {
  readonly cfg: CdnPathwayConfig;
  priorityRank: number;
  requests: number;
  errors: number;
  consecutiveErrors: number;
  avgTtfbMs: number;
  ewmaThroughputKbps: number;
  stallCount: number;
  penalizedUntilMs: number;
}

/** Multi-CDN real-time traffic steering & mid-stream failover engine. */
export interface MultiCdnSteeringEngine {
  getActivePathway(): CdnPathwayConfig;
  resolveSegmentUrl(relativePath: string): string;
  recordSegmentSample(sample: {
    pathwayId: string;
    ok: boolean;
    status?: number;
    ttfbMs?: number;
    bytes?: number;
    durationMs?: number;
    cmsdDynamicHeader?: string | null;
  }): { switched: boolean; activePathwayId: string; reason: string | null };
  recordStall(pathwayId: string): { switched: boolean; activePathwayId: string };
  refreshSteeringManifest(urlOverride?: string): Promise<boolean>;
  isManifestExpired(): boolean;
  getHealthSnapshot(): readonly CdnPathwayHealth[];
}
