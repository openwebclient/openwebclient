import type { CircuitBreakerPolicy } from './types.ts';

/** Package service identifier surfaced in `/health` diagnostics. */
export const BRIDGE_SERVICE_NAME = 'openclient-bridge' as const;

/** Default TCP port bound by the `openclient-bridge` CLI and Docker image. */
export const DEFAULT_BRIDGE_PORT = 8787;

/** Header specifying an explicit allowed target server origin when routing through `/proxy`. */
export const GATEWAY_HEADER_TARGET = 'x-openclient-target';

/** Chrome Private Network Access preflight request header. */
export const GATEWAY_HEADER_PNA_REQ = 'access-control-request-private-network';

/** Chrome Private Network Access preflight response opt-in header. */
export const GATEWAY_HEADER_PNA_ALLOW = 'access-control-allow-private-network';

/** Path prefix used when multiplexing explicit target origins through a single bridge. */
export const GATEWAY_PROXY_TARGET_PREFIX = '/proxy/t/';

/** Health endpoint path exposed by the gateway HTTP server. */
export const GATEWAY_HEALTH_PATH = '/health';

/** Authentication headers forwarded verbatim to upstream Jellyfin/media servers. */
export const GATEWAY_FORWARDED_AUTH_HEADERS: readonly string[] = Object.freeze([
  'authorization',
  'x-emby-authorization',
  'x-mediabrowser-token',
]);

/** Response headers preserved verbatim across streaming HTTP and `206` Range replies. */
export const GATEWAY_PASSTHROUGH_RESPONSE_HEADERS: readonly string[] = Object.freeze([
  'content-type',
  'content-encoding',
  'content-length',
  'content-range',
  'accept-ranges',
  'vary',
  'etag',
  'last-modified',
  'cache-control',
  'content-disposition',
]);

/** Default circuit-breaker thresholds for upstream gateway calls. */
export const DEFAULT_CIRCUIT_POLICY: CircuitBreakerPolicy = Object.freeze({
  failureThreshold: 3,
  openDurationMs: 15_000,
  halfOpenMaxProbes: 1,
});
