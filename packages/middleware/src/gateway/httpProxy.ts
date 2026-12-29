import http from 'node:http';
import https from 'node:https';
import {
  GATEWAY_HEALTH_PATH,
  type GatewayHealthPayload,
} from '../protocol/index.ts';
import type { CircuitBreaker } from './circuitBreaker.ts';
import {
  buildClientResponseHeaders,
  buildUpstreamRequestHeaders,
  readBoundedText,
  resolveGatewayBaseUrl,
  sendGatewayError,
} from './httpHelpers.ts';
import {
  isDashContentType,
  isHlsContentType,
  rewriteDashMpd,
  rewriteHlsManifest,
} from './manifestRewriter.ts';
import { buildCorsAndPnaHeaders, isOriginAllowed, resolveAllowedTargetUrl } from './originGuard.ts';
import type { GatewayCorsConfig } from './types.ts';

/** Dependencies injected into the HTTP request handler of the gateway. */
export interface HttpProxyDeps {
  readonly targetOrigin: string;
  readonly allowedTargetOrigins: readonly string[];
  readonly cors: GatewayCorsConfig;
  readonly tokenHeaderName: string | null;
  readonly upstreamTimeoutMs: number;
  readonly retryAttempts: number;
  readonly circuitBreaker: CircuitBreaker;
  readonly getHealth: () => GatewayHealthPayload;
  readonly getFallbackBaseUrl: () => string;
}

/** Creates the Node `http.RequestListener` handling CORS/PNA, `/health`, streaming `Range`, and manifests. */
export const createHttpProxyHandler = (deps: HttpProxyDeps): http.RequestListener => {
  return (req, res) => {
    const corsHeaders = buildCorsAndPnaHeaders(req.headers, deps.cors);
    const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;

    if (!isOriginAllowed(reqOrigin, deps.cors.allowedOrigins)) {
      sendGatewayError(res, corsHeaders, 403, 'FORBIDDEN_ORIGIN', 'Origin not allowed.', false);
      return;
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    const rawUrl = req.url || '/';
    if (req.method === 'GET' && rawUrl.split('?')[0] === GATEWAY_HEALTH_PATH) {
      const body = JSON.stringify(deps.getHealth());
      res.writeHead(200, {
        ...corsHeaders,
        'content-type': 'application/json; charset=utf-8',
        'content-length': String(Buffer.byteLength(body)),
        'cache-control': 'no-store',
      });
      res.end(body);
      return;
    }

    const resolved = resolveAllowedTargetUrl(rawUrl, req.headers, deps.targetOrigin, deps.allowedTargetOrigins);
    if (!resolved.ok) {
      sendGatewayError(res, corsHeaders, resolved.status, resolved.code, resolved.message, false);
      return;
    }

    if (!deps.circuitBreaker.canExecute()) {
      sendGatewayError(res, corsHeaders, 503, 'CIRCUIT_OPEN', 'Upstream circuit breaker is open.', true, resolved.targetOrigin);
      return;
    }

    const method = req.method || 'GET';
    const idempotent = method === 'GET' || method === 'HEAD';
    const maxAttempts = idempotent ? Math.max(1, 1 + deps.retryAttempts) : 1;
    const isManifestCandidate =
      isHlsContentType(undefined, resolved.targetUrl.pathname) ||
      isDashContentType(undefined, resolved.targetUrl.pathname);

    const dispatchAttempt = (attempt: number): void => {
      const transport = resolved.targetUrl.protocol === 'https:' ? https : http;
      const upstreamHeaders = buildUpstreamRequestHeaders(req.headers, resolved.targetUrl, deps.tokenHeaderName, isManifestCandidate);
      const proxyReq = transport.request(resolved.targetUrl, { method, headers: upstreamHeaders, timeout: deps.upstreamTimeoutMs }, (proxyRes) => {
        const status = proxyRes.statusCode ?? 502;
        if (status >= 500) deps.circuitBreaker.recordFailure();
        else deps.circuitBreaker.recordSuccess();

        const rawContentType = typeof proxyRes.headers['content-type'] === 'string' ? proxyRes.headers['content-type'] : undefined;
        const shouldRewriteHls = status === 200 && isHlsContentType(rawContentType, resolved.targetUrl.pathname);
        const shouldRewriteDash = status === 200 && isDashContentType(rawContentType, resolved.targetUrl.pathname);
        const outHeaders = buildClientResponseHeaders(proxyRes.headers, corsHeaders);

        if (shouldRewriteHls || shouldRewriteDash) {
          void readBoundedText(proxyRes).then((text) => {
            const rewriteCtx = { gatewayBaseUrl: resolveGatewayBaseUrl(req, deps.getFallbackBaseUrl()), upstreamUrl: resolved.targetUrl.toString(), targetOrigin: resolved.targetOrigin };
            const rewritten = shouldRewriteHls ? rewriteHlsManifest(text, rewriteCtx) : rewriteDashMpd(text, rewriteCtx);
            delete outHeaders['content-encoding'];
            outHeaders['content-length'] = String(Buffer.byteLength(rewritten, 'utf8'));
            res.writeHead(status, outHeaders);
            res.end(rewritten);
          }).catch(() => {
            sendGatewayError(res, corsHeaders, 502, 'UPSTREAM_UNAVAILABLE', 'Failed reading upstream manifest.', true, resolved.targetOrigin);
          });
          return;
        }

        res.writeHead(status, outHeaders);
        proxyRes.pipe(res);
      });

      proxyReq.on('timeout', () => {
        proxyReq.destroy(new Error('GATEWAY_TIMEOUT'));
      });

      proxyReq.on('error', (err) => {
        if (!res.headersSent && idempotent && attempt < maxAttempts) {
          dispatchAttempt(attempt + 1);
          return;
        }
        deps.circuitBreaker.recordFailure();
        const timedOut = err.message === 'GATEWAY_TIMEOUT';
        sendGatewayError(res, corsHeaders, timedOut ? 504 : 502, timedOut ? 'GATEWAY_TIMEOUT' : 'UPSTREAM_UNAVAILABLE', timedOut ? 'Upstream request timed out.' : 'Upstream server is unreachable.', true, resolved.targetOrigin);
      });

      if (idempotent) {
        proxyReq.end();
      } else {
        req.pipe(proxyReq);
      }
    };

    dispatchAttempt(1);
  };
};
