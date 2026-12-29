import {
  GATEWAY_HEADER_TARGET,
  buildGatewayProxyPath,
  normalizeOrigin,
  toWebSocketOrigin,
  type CapabilityNegotiationResult,
  type GatewayHealthPayload,
} from '../protocol/index.ts';
import {
  probeGatewayHealth,
  resolveTransportMode,
  type MiddlewareFetchLike,
} from './capabilityNegotiator.ts';

/** Configuration options for `createMiddlewareClient`. */
export interface MiddlewareClientOptions {
  readonly targetUrl: string;
  readonly gatewayUrl?: string | null;
  readonly pageOrigin?: string;
  readonly preferGateway?: boolean;
  readonly authHeaders?: Readonly<Record<string, string>>;
  readonly fetchImpl?: MiddlewareFetchLike | null;
}

/** Browser/TV-safe transport client resolving direct vs gateway URLs and auth forwarding. */
export interface MiddlewareClient {
  getNegotiation(): CapabilityNegotiationResult;
  setTarget(next: { targetUrl: string; gatewayUrl?: string | null; preferGateway?: boolean }): CapabilityNegotiationResult;
  buildRequestUrl(upstreamPathOrUrl: string): string;
  buildStreamUrl(upstreamPathOrUrl: string): string;
  buildSocketUrl(socketPath?: string, queryParams?: Readonly<Record<string, string>>): string;
  request(upstreamPathOrUrl: string, init?: RequestInit): Promise<Response>;
  checkHealth(): Promise<{ readonly ok: boolean; readonly status: number; readonly payload?: GatewayHealthPayload }>;
}

const extractRelativePath = (upstreamPathOrUrl: string, targetOrigin: string): string => {
  const trimmed = upstreamPathOrUrl.trim();
  if (!trimmed) return '/';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const parsed = new URL(trimmed);
    return `${parsed.pathname}${parsed.search}`;
  }
  const resolved = new URL(trimmed.startsWith('/') ? trimmed : `/${trimmed}`, targetOrigin);
  return `${resolved.pathname}${resolved.search}`;
};

/** Creates a lightweight browser/Smart-TV SDK client (`direct` or `gateway` mode). */
export const createMiddlewareClient = (options: MiddlewareClientOptions): MiddlewareClient => {
  let targetUrl = options.targetUrl;
  let gatewayUrl = options.gatewayUrl ?? null;
  let preferGateway = options.preferGateway ?? false;
  const fetchFn: MiddlewareFetchLike | null =
    options.fetchImpl ?? (typeof fetch === 'function' ? (u, i) => fetch(u, i) : null);

  const getNegotiation = (): CapabilityNegotiationResult => {
    return resolveTransportMode({
      targetUrl,
      gatewayUrl,
      preferGateway,
      ...(options.pageOrigin !== undefined ? { pageOrigin: options.pageOrigin } : {}),
    });
  };

  const buildRequestUrl = (upstreamPathOrUrl: string): string => {
    const neg = getNegotiation();
    const targetOrigin = normalizeOrigin(neg.targetOrigin) ?? neg.targetOrigin;
    const rel = extractRelativePath(upstreamPathOrUrl, targetOrigin);
    if (neg.mode === 'gateway' && neg.gatewayOrigin) {
      return `${neg.gatewayOrigin}${buildGatewayProxyPath(rel, targetOrigin)}`;
    }
    return `${targetOrigin}${rel}`;
  };

  const buildSocketUrl = (socketPath = '/socket', queryParams: Readonly<Record<string, string>> = {}): string => {
    const neg = getNegotiation();
    const targetOrigin = normalizeOrigin(neg.targetOrigin) ?? neg.targetOrigin;
    const search = new URLSearchParams(queryParams).toString();
    const basePath = socketPath.startsWith('/') ? socketPath : `/${socketPath}`;
    const fullPath = search ? `${basePath}?${search}` : basePath;

    if (neg.mode === 'gateway' && neg.gatewayOrigin) {
      const wsBase = toWebSocketOrigin(neg.gatewayOrigin) ?? neg.gatewayOrigin;
      return `${wsBase}${buildGatewayProxyPath(fullPath, targetOrigin)}`;
    }
    const wsTarget = toWebSocketOrigin(targetOrigin) ?? targetOrigin;
    return `${wsTarget}${fullPath}`;
  };

  const request = async (upstreamPathOrUrl: string, init: RequestInit = {}): Promise<Response> => {
    if (!fetchFn) {
      throw new Error('No fetch implementation available for MiddlewareClient.');
    }

    const neg = getNegotiation();
    const headers = new Headers(init.headers);
    for (const [k, v] of Object.entries(options.authHeaders ?? {})) {
      if (!headers.has(k)) headers.set(k, v);
    }

    if (neg.mode === 'gateway') {
      headers.set(GATEWAY_HEADER_TARGET, neg.targetOrigin);
    }
    return fetchFn(buildRequestUrl(upstreamPathOrUrl), { ...init, headers });
  };

  const client: MiddlewareClient = {
    getNegotiation,
    setTarget(next) {
      targetUrl = next.targetUrl;
      if (next.gatewayUrl !== undefined) gatewayUrl = next.gatewayUrl;
      if (next.preferGateway !== undefined) preferGateway = next.preferGateway;
      return getNegotiation();
    },
    buildRequestUrl,
    buildStreamUrl: buildRequestUrl,
    buildSocketUrl,
    request,
    checkHealth: () => {
      const neg = getNegotiation();
      return neg.gatewayOrigin
        ? probeGatewayHealth(neg.gatewayOrigin, fetchFn)
        : Promise.resolve({ ok: false, status: 0 });
    },
  };

  return Object.freeze(client);
};
