const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/**
 * Returns `true` when an HTTPS page attempts to load media/assets from an insecure `http://`
 * non-loopback origin (browsers block HTTPS -> HTTP LAN IP media & refuse to auto-upgrade IPs).
 */
export const isMixedContentIpOrigin = (
  serverUrl: string,
  pageProtocol: string = typeof window !== 'undefined' && window.location ? window.location.protocol : 'http:',
): boolean => {
  if (pageProtocol !== 'https:') return false;

  try {
    const parsed = new URL(serverUrl.trim());
    if (parsed.protocol !== 'http:') return false;
    return !LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
};

/** Returns a single concise actionable message explaining how to resolve HTTPS -> HTTP LAN IP blocking. */
export const formatMixedContentGuidance = (origin: string): string =>
  `Browser blocked insecure HTTP media from ${origin} on this HTTPS page. Connect via HTTPS (reverse proxy/Tailscale) or an http://localhost LAN bridge.`;
