import { TRANSPORT_MODE } from '@openwebclient/data-types';
import { BRIDGE_SERVICE_NAME } from '../protocol/constants.ts';
import {
  GATEWAY_HEALTH_PATH,
  isCircuitState,
  isPrivateOrLoopbackHost,
  normalizeOrigin,
  type CapabilityNegotiationResult,
  type GatewayHealthPayload,
} from '../protocol/index.ts';

/** Inputs evaluated to pick `direct` vs `gateway` transport for a server profile. */
export interface NegotiateTransportOptions {
  readonly targetUrl: string;
  readonly gatewayUrl?: string | null;
  readonly pageOrigin?: string;
  readonly preferGateway?: boolean;
}

/** Minimal `fetch`-compatible signature safe for browsers, TVs, and unit tests. */
export type MiddlewareFetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** Resolves whether requests should hit the media server directly or route via `openclient-bridge`. */
export const resolveTransportMode = (opts: NegotiateTransportOptions): CapabilityNegotiationResult => {
  const targetOrigin = normalizeOrigin(opts.targetUrl) ?? opts.targetUrl.trim().replace(/\/+$/, '');
  const gatewayOrigin = opts.gatewayUrl ? normalizeOrigin(opts.gatewayUrl) : null;

  let pageProtocol = 'http:';
  let pageHost = '';
  if (opts.pageOrigin) {
    try {
      const parsedPage = new URL(opts.pageOrigin);
      pageProtocol = parsedPage.protocol;
      pageHost = parsedPage.hostname;
    } catch {
      pageProtocol = 'http:';
    }
  } else if (typeof globalThis.location?.origin === 'string') {
    pageProtocol = globalThis.location.protocol;
    pageHost = globalThis.location.hostname;
  }

  let targetProtocol = 'http:';
  let targetHost = '';
  try {
    const parsedTarget = new URL(targetOrigin);
    targetProtocol = parsedTarget.protocol;
    targetHost = parsedTarget.hostname;
  } catch {
    targetProtocol = 'http:';
  }

  const targetIsPrivate = isPrivateOrLoopbackHost(targetHost);
  const pageIsPrivate = pageHost ? isPrivateOrLoopbackHost(pageHost) : false;
  const mixedContentBlocked = pageProtocol === 'https:' && targetProtocol === 'http:' && targetHost !== '127.0.0.1' && targetHost !== 'localhost';
  const requiresPrivateNetworkAccess = targetIsPrivate && !pageIsPrivate && Boolean(pageHost);

  if (gatewayOrigin && (opts.preferGateway || mixedContentBlocked || requiresPrivateNetworkAccess)) {
    const reason = mixedContentBlocked
      ? 'HTTPS page cannot fetch insecure HTTP LAN origin directly (Mixed Content).'
      : requiresPrivateNetworkAccess
        ? 'Public origin targeting private LAN host requires Private Network Access gateway.'
        : 'Gateway mode explicitly preferred for this server profile.';
    return Object.freeze({
      mode: TRANSPORT_MODE.GATEWAY,
      reason,
      requiresPrivateNetworkAccess,
      mixedContentBlocked,
      targetOrigin,
      gatewayOrigin,
    });
  }

  return Object.freeze({
    mode: TRANSPORT_MODE.DIRECT,
    reason: mixedContentBlocked
      ? 'Mixed Content detected with no HTTPS gateway configured; direct request may be blocked.'
      : 'Direct origin transport selected.',
    requiresPrivateNetworkAccess,
    mixedContentBlocked,
    targetOrigin,
    gatewayOrigin,
  });
};

/** Probes `<gatewayOrigin>/health` to verify `openclient-bridge` reachability and circuit state. */
export const probeGatewayHealth = async (
  gatewayUrl: string,
  fetchImpl: MiddlewareFetchLike | null = typeof fetch === 'function' ? (u, i) => fetch(u, i) : null,
): Promise<{ readonly ok: boolean; readonly status: number; readonly payload?: GatewayHealthPayload }> => {
  const origin = normalizeOrigin(gatewayUrl);
  if (!origin || !fetchImpl) return { ok: false, status: 0 };

  try {
    const res = await fetchImpl(`${origin}${GATEWAY_HEALTH_PATH}`, { method: 'GET' });
    if (!res.ok) return { ok: false, status: res.status };

    const parsed: unknown = await res.json();
    if (!parsed || typeof parsed !== 'object' || Reflect.get(parsed, 'ok') !== true) {
      return { ok: false, status: res.status };
    }

    const service = Reflect.get(parsed, 'service');
    const version = Reflect.get(parsed, 'version');
    const targetOrigin = Reflect.get(parsed, 'targetOrigin');
    const uptimeMs = Reflect.get(parsed, 'uptimeMs');
    const circuitState = Reflect.get(parsed, 'circuitState');

    if (
      service !== BRIDGE_SERVICE_NAME ||
      typeof version !== 'string' ||
      typeof targetOrigin !== 'string' ||
      typeof uptimeMs !== 'number' ||
      !isCircuitState(circuitState)
    ) {
      return { ok: false, status: res.status };
    }

    return {
      ok: true,
      status: res.status,
      payload: {
        ok: true,
        service,
        version,
        targetOrigin,
        uptimeMs,
        circuitState,
        features: ['http-range', 'hls-rewrite', 'dash-rewrite', 'ws-proxy', 'pna'],
      },
    };
  } catch {
    return { ok: false, status: 0 };
  }
};
