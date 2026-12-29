import { GATEWAY_PROXY_TARGET_PREFIX } from './constants.ts';

/** Validates an `http:` or `https:` URL and returns its normalized origin without trailing slash. */
export const normalizeOrigin = (rawUrl: string): string | null => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.origin;
  } catch {
    return null;
  }
};

/** Checks whether a hostname targets loopback, `.local`/`.lan`, or RFC 1918 private IPv4 ranges. */
export const isPrivateOrLoopbackHost = (hostname: string): boolean => {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return false;
  if (host === 'localhost' || host === '::1' || host.endsWith('.local') || host.endsWith('.lan')) {
    return true;
  }

  const parts = host.split('.');
  if (parts.length !== 4) return false;

  const octets = parts.map((segment) => (/^\d{1,3}$/.test(segment) ? Number(segment) : -1));
  const [a, b, c, d] = octets;
  if (
    a === undefined ||
    b === undefined ||
    c === undefined ||
    d === undefined ||
    [a, b, c, d].some((n) => n < 0 || n > 255)
  ) {
    return false;
  }

  if (a === 10 || a === 127) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  return false;
};

/** Builds a gateway `/proxy/t/<encodedOrigin><pathAndQuery>` route preserving template tokens like `$Number$`. */
export const buildGatewayProxyPath = (upstreamPathAndQuery: string, targetOrigin: string): string => {
  const cleanOrigin = normalizeOrigin(targetOrigin);
  if (!cleanOrigin) {
    throw new Error(`Invalid gateway target origin: "${targetOrigin}"`);
  }
  const suffix = upstreamPathAndQuery.startsWith('/') ? upstreamPathAndQuery : `/${upstreamPathAndQuery}`;
  return `${GATEWAY_PROXY_TARGET_PREFIX}${encodeURIComponent(cleanOrigin)}${suffix}`;
};

/** Parses `/proxy/t/<encodedOrigin>/...` into its target origin and upstream path+query, or returns `null`. */
export const parseGatewayProxyPath = (
  pathnameAndSearch: string,
): { readonly targetOrigin: string; readonly upstreamPathAndQuery: string } | null => {
  if (!pathnameAndSearch.startsWith(GATEWAY_PROXY_TARGET_PREFIX)) return null;

  const remainder = pathnameAndSearch.slice(GATEWAY_PROXY_TARGET_PREFIX.length);
  const slashIdx = remainder.indexOf('/');
  const queryIdx = remainder.indexOf('?');
  const splitIdx =
    slashIdx === -1 ? queryIdx : queryIdx === -1 ? slashIdx : Math.min(slashIdx, queryIdx);

  const rawEncodedOrigin = splitIdx === -1 ? remainder : remainder.slice(0, splitIdx);
  const rawUpstream = splitIdx === -1 ? '/' : remainder.slice(splitIdx);
  const upstreamPathAndQuery = rawUpstream.startsWith('/') ? rawUpstream : `/${rawUpstream}`;

  try {
    const decoded = decodeURIComponent(rawEncodedOrigin);
    const targetOrigin = normalizeOrigin(decoded);
    if (!targetOrigin) return null;
    return { targetOrigin, upstreamPathAndQuery };
  } catch {
    return null;
  }
};

/** Converts an `http:`/`https:` base URL into its `ws:`/`wss:` scheme equivalent. */
export const toWebSocketOrigin = (httpUrl: string): string | null => {
  const origin = normalizeOrigin(httpUrl);
  if (!origin) return null;
  if (origin.startsWith('https://')) return `wss://${origin.slice('https://'.length)}`;
  return `ws://${origin.slice('http://'.length)}`;
};
