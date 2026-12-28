export {
  createCircuitBreaker,
  type CircuitBreaker,
  type CircuitBreakerSnapshot,
} from './circuitBreaker.ts';
export {
  createGatewayServer,
  startGatewayServer,
} from './createGatewayServer.ts';
export { createHttpProxyHandler, type HttpProxyDeps } from './httpProxy.ts';
export {
  isDashContentType,
  isHlsContentType,
  rewriteDashMpd,
  rewriteHlsManifest,
  rewriteMediaUrlToGateway,
  type ManifestRewriteContext,
} from './manifestRewriter.ts';
export {
  buildCorsAndPnaHeaders,
  isOriginAllowed,
  resolveAllowedTargetUrl,
  type TargetResolution,
} from './originGuard.ts';
export type {
  GatewayConfig,
  GatewayCorsConfig,
  GatewayHandle,
  StartGatewayOptions,
} from './types.ts';
export { attachWebSocketProxy, type WsProxyDeps } from './wsProxy.ts';
