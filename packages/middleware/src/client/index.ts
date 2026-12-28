export {
  probeGatewayHealth,
  resolveTransportMode,
  type MiddlewareFetchLike,
  type NegotiateTransportOptions,
} from './capabilityNegotiator.ts';
export {
  createMiddlewareClient,
  type MiddlewareClient,
  type MiddlewareClientOptions,
} from './middlewareClient.ts';
export {
  MIDDLEWARE_SERVER_SWITCH_EVENT,
  createServerSwitcher,
  type CreateServerSwitcherOptions,
  type MiddlewareServerSwitchEventDetail,
  type ServerSwitchListener,
  type ServerSwitcher,
} from './serverSwitcher.ts';
