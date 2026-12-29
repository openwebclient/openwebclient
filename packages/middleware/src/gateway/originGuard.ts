import type http from 'node:http';
import {
  GATEWAY_FORWARDED_AUTH_HEADERS,
  GATEWAY_HEADER_PNA_ALLOW,
  GATEWAY_HEADER_PNA_REQ,
  GATEWAY_HEADER_TARGET,
  normalizeOrigin,
  parseGatewayProxyPath,
  type GatewayRouteErrorCode,
} from '../protocol/index.ts';
import type { GatewayCorsConfig } from './types.ts';

const BASE_ALLOW_HEADERS: readonly string[] = [
  'content-type',
  'range',
  'if-range',
  'if-none-match',
  'if-modified-since',
  GATEWAY_HEADER_TARGET,
  ...GATEWAY_FORWARDED_AUTH_HEADERS,
];

const matchesWildcardOrigin = (origin: string, pattern: string): boolean => {
  const starIdx = pattern.indexOf('*');
  if (starIdx === -1) return origin === pattern;
  const prefix = pattern.slice(0, starIdx);
  const suffix = pattern.slice(starIdx + 1);
  return origin.startsWith(prefix) && origin.endsWith(suffix) && origin.length >= prefix.length + suffix.length;
};

/** Checks whether a request `Origin` header is permitted by the gateway allowlist. */
export const isOriginAllowed = (origin: string | undefined, allowedOrigins: readonly string[]): boolean => {
  if (!origin) return true;
  if (allowedOrigins.includes('*')) return true;
  const normalized = normalizeOrigin(origin);
  if (!normalized) return false;
  return allowedOrigins.some((entry) => matchesWildcardOrigin(normalized, entry.trim()));
};

/** Builds CORS and Chrome Private Network Access headers for responses and `OPTIONS` preflights. */
export const buildCorsAndPnaHeaders = (
  reqHeaders: http.IncomingHttpHeaders,
  cors: GatewayCorsConfig,
): Record<string, string> => {
  const headers: Record<string, string> = {};
  const originHeader = typeof reqHeaders.origin === 'string' ? reqHeaders.origin : undefined;
  const allowWildcard = cors.allowedOrigins.includes('*') && !cors.allowCredentials;

  if (allowWildcard) {
    headers['access-control-allow-origin'] = '*';
  } else if (originHeader && isOriginAllowed(originHeader, cors.allowedOrigins)) {
    headers['access-control-allow-origin'] = originHeader;
    headers['vary'] = 'Origin';
  }

  if (cors.allowCredentials && headers['access-control-allow-origin'] && !allowWildcard) {
    headers['access-control-allow-credentials'] = 'true';
  }

  const allowHeaders = new Set([...BASE_ALLOW_HEADERS, ...(cors.extraAllowHeaders ?? []).map((h) => h.toLowerCase())]);
  headers['access-control-allow-methods'] = 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS';
  headers['access-control-allow-headers'] = [...allowHeaders].join(', ');
  headers['access-control-expose-headers'] = 'Content-Range, Accept-Ranges, Content-Length, Content-Type, ETag';

  const pnaRequested = reqHeaders[GATEWAY_HEADER_PNA_REQ] === 'true';
  if (cors.allowPrivateNetwork !== false && (pnaRequested || originHeader !== undefined)) {
    headers[GATEWAY_HEADER_PNA_ALLOW] = 'true';
  }

  return headers;
};

/** Resolved upstream URL or structured SSRF/validation failure. */
export type TargetResolution =
  | { readonly ok: true; readonly targetUrl: URL; readonly targetOrigin: string }
  | { readonly ok: false; readonly status: number; readonly code: GatewayRouteErrorCode; readonly message: string };

/** Resolves and strictly allowlist-validates the upstream target URL for a gateway request. */
export const resolveAllowedTargetUrl = (
  reqUrl: string,
  reqHeaders: http.IncomingHttpHeaders,
  defaultTargetOrigin: string,
  allowedTargetOrigins: readonly string[],
): TargetResolution => {
  const allowSet = new Set(
    allowedTargetOrigins.map((o) => normalizeOrigin(o)).filter((o): o is string => o !== null),
  );
  let targetOrigin = defaultTargetOrigin;
  let upstreamPathAndQuery = reqUrl.startsWith('/') ? reqUrl : `/${reqUrl}`;

  const parsedProxy = parseGatewayProxyPath(upstreamPathAndQuery);
  if (parsedProxy) {
    targetOrigin = parsedProxy.targetOrigin;
    upstreamPathAndQuery = parsedProxy.upstreamPathAndQuery;
  } else {
    const reqUrlObj = new URL(upstreamPathAndQuery, 'http://gateway.local');
    const queryTarget = reqUrlObj.searchParams.get('target');
    const headerTarget = typeof reqHeaders[GATEWAY_HEADER_TARGET] === 'string' ? reqHeaders[GATEWAY_HEADER_TARGET] : null;
    const explicitTarget = queryTarget ?? headerTarget;

    if (explicitTarget) {
      const clean = normalizeOrigin(explicitTarget);
      if (!clean) {
        return { ok: false, status: 403, code: 'TARGET_NOT_ALLOWED', message: 'Invalid target origin override.' };
      }
      targetOrigin = clean;
    }
    if (reqUrlObj.pathname === '/proxy') {
      const explicitPath = reqUrlObj.searchParams.get('path') ?? '/';
      upstreamPathAndQuery = explicitPath.startsWith('/') ? explicitPath : `/${explicitPath}`;
    }
  }

  const normalizedTarget = normalizeOrigin(targetOrigin);
  if (!normalizedTarget || !allowSet.has(normalizedTarget)) {
    return {
      ok: false,
      status: 403,
      code: 'TARGET_NOT_ALLOWED',
      message: 'Requested upstream target origin is not in the gateway allowlist.',
    };
  }

  try {
    const resolved = new URL(upstreamPathAndQuery, normalizedTarget);
    if (resolved.origin !== normalizedTarget) {
      return {
        ok: false,
        status: 403,
        code: 'TARGET_NOT_ALLOWED',
        message: 'Upstream path attempted cross-origin escape.',
      };
    }
    return { ok: true, targetUrl: resolved, targetOrigin: normalizedTarget };
  } catch {
    return { ok: false, status: 400, code: 'BAD_REQUEST', message: 'Malformed proxy request path.' };
  }
};
