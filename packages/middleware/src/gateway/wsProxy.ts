import type http from 'node:http';
import net from 'node:net';
import type { Duplex } from 'node:stream';
import tls from 'node:tls';
import { GATEWAY_FORWARDED_AUTH_HEADERS } from '../protocol/index.ts';
import type { CircuitBreaker } from './circuitBreaker.ts';
import { isOriginAllowed, resolveAllowedTargetUrl } from './originGuard.ts';

/** Configuration passed to the RFC 6455 WebSocket upgrade socket tunnel. */
export interface WsProxyDeps {
  readonly targetOrigin: string;
  readonly allowedTargetOrigins: readonly string[];
  readonly allowedOrigins: readonly string[];
  readonly tokenHeaderName: string | null;
  readonly upstreamTimeoutMs: number;
  readonly circuitBreaker: CircuitBreaker;
}

const WS_FORWARD_HEADERS: readonly string[] = [
  'upgrade',
  'connection',
  'sec-websocket-key',
  'sec-websocket-version',
  'sec-websocket-protocol',
  'sec-websocket-extensions',
  'user-agent',
  ...GATEWAY_FORWARDED_AUTH_HEADERS,
];

const rejectUpgrade = (socket: Duplex, statusLine: string): void => {
  if (!socket.destroyed) {
    socket.end(`HTTP/1.1 ${statusLine}\r\nConnection: close\r\n\r\n`);
  }
};

const buildUpgradeHandshake = (
  req: http.IncomingMessage,
  targetUrl: URL,
  tokenHeaderName: string | null,
): string => {
  const pathAndQuery = `${targetUrl.pathname}${targetUrl.search}`;
  const lines = [`GET ${pathAndQuery} HTTP/1.1`, `Host: ${targetUrl.host}`];
  const passNames = new Set([
    ...WS_FORWARD_HEADERS,
    ...(tokenHeaderName ? [tokenHeaderName.toLowerCase()] : []),
  ]);

  for (const name of passNames) {
    const val = req.headers[name];
    if (typeof val === 'string' && val.length > 0) {
      lines.push(`${name}: ${val}`);
    } else if (Array.isArray(val) && val.length > 0) {
      lines.push(`${name}: ${val.join(', ')}`);
    }
  }
  if (!req.headers.upgrade) lines.push('Upgrade: websocket');
  if (!req.headers.connection) lines.push('Connection: Upgrade');

  return `${lines.join('\r\n')}\r\n\r\n`;
};

/** Attaches a zero-dependency bidirectional TCP/TLS WebSocket upgrade tunnel to an HTTP server. */
export const attachWebSocketProxy = (server: http.Server, deps: WsProxyDeps): void => {
  server.on('upgrade', (req, clientSocket, head) => {
    const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
    if (!isOriginAllowed(reqOrigin, deps.allowedOrigins)) {
      rejectUpgrade(clientSocket, '403 Forbidden');
      return;
    }

    const resolved = resolveAllowedTargetUrl(req.url || '/', req.headers, deps.targetOrigin, deps.allowedTargetOrigins);
    if (!resolved.ok) {
      rejectUpgrade(clientSocket, `${resolved.status} Forbidden`);
      return;
    }

    if (!deps.circuitBreaker.canExecute()) {
      rejectUpgrade(clientSocket, '503 Service Unavailable');
      return;
    }

    const { targetUrl } = resolved;
    const isTls = targetUrl.protocol === 'https:';
    const port = Number(targetUrl.port) || (isTls ? 443 : 80);
    const hostname = targetUrl.hostname.replace(/^\[|\]$/g, '');

    let established = false;
    const upstreamSocket: net.Socket = isTls
      ? tls.connect({ host: hostname, port, servername: hostname })
      : net.connect({ host: hostname, port });

    upstreamSocket.setTimeout(deps.upstreamTimeoutMs);

    const onConnect = (): void => {
      upstreamSocket.setTimeout(0);
      upstreamSocket.write(buildUpgradeHandshake(req, targetUrl, deps.tokenHeaderName));
      if (head.length > 0) upstreamSocket.write(head);
      clientSocket.pipe(upstreamSocket);
      upstreamSocket.pipe(clientSocket);
    };

    upstreamSocket.once(isTls ? 'secureConnect' : 'connect', onConnect);
    upstreamSocket.once('data', () => {
      if (!established) {
        established = true;
        deps.circuitBreaker.recordSuccess();
      }
    });

    upstreamSocket.on('timeout', () => {
      upstreamSocket.destroy(new Error('Upstream WebSocket handshake timed out'));
    });

    upstreamSocket.on('error', () => {
      if (!established) {
        deps.circuitBreaker.recordFailure();
        rejectUpgrade(clientSocket, '502 Bad Gateway');
      } else if (!clientSocket.destroyed) {
        clientSocket.destroy();
      }
    });

    clientSocket.on('error', () => {
      if (!upstreamSocket.destroyed) upstreamSocket.destroy();
    });

    clientSocket.on('close', () => {
      if (!upstreamSocket.destroyed) upstreamSocket.destroy();
    });

    upstreamSocket.on('close', () => {
      if (!clientSocket.destroyed) clientSocket.destroy();
    });
  });
};
