import type http from 'node:http';
import zlib from 'node:zlib';
import {
  GATEWAY_FORWARDED_AUTH_HEADERS,
  GATEWAY_PASSTHROUGH_RESPONSE_HEADERS,
  type GatewayErrorEnvelope,
  type GatewayRouteErrorCode,
} from '../protocol/index.ts';

/** Writes a structured JSON error envelope with CORS/PNA headers. */
export const sendGatewayError = (
  res: http.ServerResponse,
  corsHeaders: Record<string, string>,
  status: number,
  code: GatewayRouteErrorCode,
  message: string,
  retryable: boolean,
  targetOrigin?: string,
): void => {
  if (res.headersSent) return;

  const payload: GatewayErrorEnvelope = {
    ok: false,
    error: {
      code,
      message,
      status,
      retryable,
      ...(targetOrigin !== undefined ? { targetOrigin } : {}),
    },
  };

  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...corsHeaders,
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(Buffer.byteLength(body)),
    'cache-control': 'no-store',
  });
  res.end(body);
};

const MAX_MANIFEST_BYTES = 2 * 1024 * 1024;

const createDecodedStream = (
  proxyRes: http.IncomingMessage,
): http.IncomingMessage | zlib.Gunzip | zlib.BrotliDecompress | zlib.Inflate => {
  const enc = String(proxyRes.headers['content-encoding'] ?? '').trim().toLowerCase();
  const decoder = enc === 'gzip'
    ? zlib.createGunzip()
    : enc === 'br'
      ? zlib.createBrotliDecompress()
      : enc === 'deflate'
        ? zlib.createInflate()
        : null;
  if (!decoder) return proxyRes;
  proxyRes.on('error', (err) => decoder.destroy(err));
  return proxyRes.pipe(decoder);
};

/** Buffers a bounded UTF-8 manifest reply (decoding gzip/br/deflate if needed) for HLS/DASH rewriting. */
export const readBoundedText = (proxyRes: http.IncomingMessage): Promise<string> => {
  return new Promise((resolve, reject) => {
    const stream = createDecodedStream(proxyRes);
    const chunks: Buffer[] = [];
    let total = 0;

    stream.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_MANIFEST_BYTES) {
        stream.destroy(new Error('Manifest exceeds maximum rewrite buffer size'));
        return;
      }
      chunks.push(chunk);
    });

    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    stream.on('error', reject);
  });
};

/** Collects forwardable upstream request headers including auth and `Range`. */
export const buildUpstreamRequestHeaders = (
  reqHeaders: http.IncomingHttpHeaders,
  targetUrl: URL,
  tokenHeaderName: string | null | undefined,
  forceIdentityEncoding: boolean,
): Record<string, string> => {
  const out: Record<string, string> = { host: targetUrl.host };
  const passNames = new Set([
    'accept',
    'accept-language',
    'content-type',
    'content-length',
    'range',
    'if-range',
    'if-none-match',
    'if-modified-since',
    'user-agent',
    ...GATEWAY_FORWARDED_AUTH_HEADERS,
    ...(tokenHeaderName ? [tokenHeaderName.toLowerCase()] : []),
  ]);

  for (const name of passNames) {
    const val = reqHeaders[name];
    if (typeof val === 'string' && val.length > 0) {
      out[name] = val;
    } else if (Array.isArray(val) && val.length > 0) {
      out[name] = val.join(', ');
    }
  }

  if (forceIdentityEncoding) {
    out['accept-encoding'] = 'identity';
  } else if (typeof reqHeaders['accept-encoding'] === 'string') {
    out['accept-encoding'] = reqHeaders['accept-encoding'];
  }
  return out;
};

/** Copies streaming media, range, and cache headers from upstream to client response. */
export const buildClientResponseHeaders = (
  upstreamHeaders: http.IncomingHttpHeaders,
  corsHeaders: Record<string, string>,
): Record<string, string> => {
  const out: Record<string, string> = { ...corsHeaders };
  for (const name of GATEWAY_PASSTHROUGH_RESPONSE_HEADERS) {
    const val = upstreamHeaders[name];
    if (typeof val === 'string') out[name] = val;
    else if (Array.isArray(val)) out[name] = val.join(', ');
  }
  return out;
};

/** Resolves the public-facing base URL of the gateway from forwarded headers or socket metadata. */
export const resolveGatewayBaseUrl = (req: http.IncomingMessage, fallbackBaseUrl: string): string => {
  const fwdProto = typeof req.headers['x-forwarded-proto'] === 'string'
    ? req.headers['x-forwarded-proto'].split(',')[0]?.trim()
    : undefined;
  const fwdHost = typeof req.headers['x-forwarded-host'] === 'string'
    ? req.headers['x-forwarded-host'].split(',')[0]?.trim()
    : undefined;
  const host = fwdHost || req.headers.host;
  if (!host) return fallbackBaseUrl;
  const proto = fwdProto === 'https' || fwdProto === 'http' ? fwdProto : 'http';
  return `${proto}://${host}`;
};
