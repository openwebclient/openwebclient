import type { CircuitState } from './constants.ts';

/** Transport strategy selected between direct browser/TV requests and the HTTPS/WSS gateway. */
export type TransportMode = 'direct' | 'gateway';

/** Lifecycle state of the upstream gateway circuit breaker. */
export type { CircuitState };

/** Machine-readable error codes emitted in gateway JSON error envelopes. */
export type GatewayRouteErrorCode =
  | 'FORBIDDEN_ORIGIN'
  | 'TARGET_NOT_ALLOWED'
  | 'BAD_REQUEST'
  | 'UPSTREAM_UNAVAILABLE'
  | 'CIRCUIT_OPEN'
  | 'GATEWAY_TIMEOUT';

/** Structured error payload returned by the gateway on blocked or failed proxy requests. */
export interface GatewayErrorEnvelope {
  readonly ok: false;
  readonly error: {
    readonly code: GatewayRouteErrorCode;
    readonly message: string;
    readonly status: number;
    readonly retryable: boolean;
    readonly targetOrigin?: string;
  };
}

/** Health response payload returned by `GET /health`. */
export interface GatewayHealthPayload {
  readonly ok: true;
  readonly service: 'openclient-bridge';
  readonly version: string;
  readonly targetOrigin: string;
  readonly uptimeMs: number;
  readonly circuitState: CircuitState;
  readonly features: readonly ['http-range', 'hls-rewrite', 'dash-rewrite', 'ws-proxy', 'pna'];
}

/** Tuning parameters controlling gateway circuit-breaker transitions. */
export interface CircuitBreakerPolicy {
  readonly failureThreshold: number;
  readonly openDurationMs: number;
  readonly halfOpenMaxProbes: number;
}

/** Saved server endpoint entry used by the thin browser/TV client and runtime switcher. */
export interface ServerProfileEntry {
  readonly id: string;
  readonly name: string;
  readonly targetUrl: string;
  readonly gatewayUrl?: string;
  readonly mode: TransportMode;
  readonly flavor: 'jellyfin' | 'ott';
  readonly active?: boolean;
}

/** Result of evaluating browser-to-server transport capability and security constraints. */
export interface CapabilityNegotiationResult {
  readonly mode: TransportMode;
  readonly reason: string;
  readonly requiresPrivateNetworkAccess: boolean;
  readonly mixedContentBlocked: boolean;
  readonly targetOrigin: string;
  readonly gatewayOrigin: string | null;
}
