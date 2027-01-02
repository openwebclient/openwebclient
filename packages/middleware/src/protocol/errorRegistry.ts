import type { GatewayRouteErrorCode } from './types.ts';

/** Descriptor metadata coupled to each `GatewayRouteErrorCode`. */
export interface GatewayRouteErrorDescriptor {
  readonly code: GatewayRouteErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly defaultMessage: string;
}

const descriptor = (
  code: GatewayRouteErrorCode,
  status: number,
  retryable: boolean,
  defaultMessage: string,
): GatewayRouteErrorDescriptor => Object.freeze({ code, status, retryable, defaultMessage });

/** Exhaustive compile-time registry coupling every `GatewayRouteErrorCode` to its HTTP status and retryability. */
export const GATEWAY_ROUTE_ERROR_REGISTRY: Readonly<
  Record<GatewayRouteErrorCode, GatewayRouteErrorDescriptor>
> = Object.freeze({
  FORBIDDEN_ORIGIN: descriptor('FORBIDDEN_ORIGIN', 403, false, 'Request origin is not allowed by gateway policy.'),
  TARGET_NOT_ALLOWED: descriptor('TARGET_NOT_ALLOWED', 403, false, 'Target upstream server is not in the gateway allowlist.'),
  BAD_REQUEST: descriptor('BAD_REQUEST', 400, false, 'Malformed or missing gateway proxy request parameters.'),
  UPSTREAM_UNAVAILABLE: descriptor('UPSTREAM_UNAVAILABLE', 502, true, 'Upstream media server is unreachable.'),
  CIRCUIT_OPEN: descriptor('CIRCUIT_OPEN', 503, true, 'Gateway circuit breaker is open due to recent upstream failures.'),
  GATEWAY_TIMEOUT: descriptor('GATEWAY_TIMEOUT', 504, true, 'Upstream media server timed out.'),
});

/** Looks up the canonical descriptor for a `GatewayRouteErrorCode`. */
export const getGatewayRouteErrorDescriptor = (
  code: GatewayRouteErrorCode,
): GatewayRouteErrorDescriptor => GATEWAY_ROUTE_ERROR_REGISTRY[code];
