import { buildGatewayProxyPath, normalizeOrigin } from '../protocol/index.ts';

/** Rewriting context mapping an upstream HLS/DASH manifest onto the public gateway URL. */
export interface ManifestRewriteContext {
  readonly gatewayBaseUrl: string;
  readonly upstreamUrl: string;
  readonly targetOrigin: string;
}

/** Detects HLS playlists by MIME content-type or `.m3u8`/`.m3u` extension. */
export const isHlsContentType = (contentType: string | undefined, pathname: string): boolean => {
  const ct = (contentType ?? '').toLowerCase();
  if (ct.includes('mpegurl')) return true;
  const lowerPath = pathname.toLowerCase();
  return lowerPath.endsWith('.m3u8') || lowerPath.endsWith('.m3u');
};

/** Detects MPEG-DASH MPD manifests by MIME content-type or `.mpd` extension. */
export const isDashContentType = (contentType: string | undefined, pathname: string): boolean => {
  const ct = (contentType ?? '').toLowerCase();
  if (ct.includes('dash+xml')) return true;
  return pathname.toLowerCase().endsWith('.mpd');
};

/** Rewrites an upstream relative, root-relative, or target-origin URI to flow through the gateway. */
export const rewriteMediaUrlToGateway = (rawUri: string, ctx: ManifestRewriteContext): string => {
  const trimmed = rawUri.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.startsWith('#')) {
    return rawUri;
  }

  const cleanGatewayBase = ctx.gatewayBaseUrl.replace(/\/+$/, '');
  const cleanTargetOrigin = normalizeOrigin(ctx.targetOrigin);
  if (!cleanTargetOrigin) return rawUri;

  try {
    const resolved = new URL(trimmed, ctx.upstreamUrl);
    if (resolved.origin !== cleanTargetOrigin) return rawUri;
    // Preserve DASH `$Number$` / `$Time$` / `$RepresentationID$` template markers unencoded.
    const rawPathAndQuery = `${resolved.pathname}${resolved.search}`
      .replaceAll('%24', '$');
    return `${cleanGatewayBase}${buildGatewayProxyPath(rawPathAndQuery, cleanTargetOrigin)}`;
  } catch {
    return rawUri;
  }
};

/** Rewrites HLS `#EXT-X-*` `URI="..."` attributes and segment/variant lines onto the gateway. */
export const rewriteHlsManifest = (manifestText: string, ctx: ManifestRewriteContext): string => {
  const lines = manifestText.split(/\r?\n/);
  const rewritten = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return line;
    if (trimmed.startsWith('#')) {
      return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
        return `URI="${rewriteMediaUrlToGateway(uri, ctx)}"`;
      });
    }
    return rewriteMediaUrlToGateway(trimmed, ctx);
  });
  return rewritten.join('\n');
};

/** Rewrites MPEG-DASH `<BaseURL>`, `initialization="..."`, `media="..."`, and `sourceURL="..."` onto the gateway. */
export const rewriteDashMpd = (mpdText: string, ctx: ManifestRewriteContext): string => {
  const withBaseUrls = mpdText.replace(
    /(<BaseURL\b[^>]*>)([^<]+)(<\/BaseURL>)/gi,
    (_match, openTag: string, innerUri: string, closeTag: string) => {
      return `${openTag}${rewriteMediaUrlToGateway(innerUri, ctx)}${closeTag}`;
    },
  );

  return withBaseUrls.replace(
    /\b(initialization|media|sourceURL)="([^"]+)"/g,
    (_match, attrName: string, attrUri: string) => {
      return `${attrName}="${rewriteMediaUrlToGateway(attrUri, ctx)}"`;
    },
  );
};
