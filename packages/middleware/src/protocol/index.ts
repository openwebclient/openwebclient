export {
  BRIDGE_SERVICE_NAME,
  CIRCUIT_STATE,
  DEFAULT_BRIDGE_PORT,
  DEFAULT_CIRCUIT_POLICY,
  GATEWAY_FORWARDED_AUTH_HEADERS,
  GATEWAY_HEADER_PNA_ALLOW,
  GATEWAY_HEADER_PNA_REQ,
  GATEWAY_HEADER_TARGET,
  GATEWAY_HEALTH_PATH,
  GATEWAY_PASSTHROUGH_RESPONSE_HEADERS,
  GATEWAY_PROXY_TARGET_PREFIX,
  isCircuitState,
} from './constants.ts';
export {
  GATEWAY_ROUTE_ERROR_REGISTRY,
  getGatewayRouteErrorDescriptor,
  type GatewayRouteErrorDescriptor,
} from './errorRegistry.ts';
export type {
  CapabilityNegotiationResult,
  CircuitBreakerPolicy,
  CircuitState,
  GatewayErrorEnvelope,
  GatewayHealthPayload,
  GatewayRouteErrorCode,
  ServerProfileEntry,
  TransportMode,
} from './types.ts';
export {
  buildGatewayProxyPath,
  isPrivateOrLoopbackHost,
  normalizeOrigin,
  parseGatewayProxyPath,
  toWebSocketOrigin,
} from './urlCodec.ts';
