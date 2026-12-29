import http from 'node:http';
import {
  BRIDGE_SERVICE_NAME,
  DEFAULT_BRIDGE_PORT,
  normalizeOrigin,
  type GatewayHealthPayload,
} from '../protocol/index.ts';
import { createCircuitBreaker } from './circuitBreaker.ts';
import { createHttpProxyHandler } from './httpProxy.ts';
import type { GatewayConfig, GatewayCorsConfig, GatewayHandle, StartGatewayOptions } from './types.ts';
import { attachWebSocketProxy } from './wsProxy.ts';

/** Creates an unstarted Node `http.Server` configured as the LAN Jellyfin CORS/PNA/WS gateway. */
export const createGatewayServer = (config: GatewayConfig): {
  readonly server: http.Server;
  readonly getHealth: () => GatewayHealthPayload;
  readonly setBoundAddress: (host: string, port: number) => void;
} => {
  const targetOrigin = normalizeOrigin(config.targetOrigin);
  if (!targetOrigin) {
    throw new Error(`Invalid gateway targetOrigin: "${config.targetOrigin}"`);
  }

  const allowedTargetOrigins = config.allowedTargetOrigins?.length
    ? config.allowedTargetOrigins
    : [targetOrigin];

  const cors: GatewayCorsConfig = {
    allowedOrigins: config.allowedOrigins?.length ? config.allowedOrigins : ['*'],
    allowPrivateNetwork: config.allowPrivateNetwork ?? true,
    allowCredentials: config.allowCredentials ?? false,
    ...(config.tokenHeaderName ? { extraAllowHeaders: [config.tokenHeaderName] } : {}),
  };

  const now = config.now ?? (() => Date.now());
  const startedAt = now();
  const circuitBreaker = createCircuitBreaker(config.circuitBreaker, now);
  let fallbackBaseUrl = `http://127.0.0.1:${DEFAULT_BRIDGE_PORT}`;

  const getHealth = (): GatewayHealthPayload => ({
    ok: true,
    service: BRIDGE_SERVICE_NAME,
    version: config.version ?? '0.1.0',
    targetOrigin,
    uptimeMs: Math.max(0, now() - startedAt),
    circuitState: circuitBreaker.getState(),
    features: ['http-range', 'hls-rewrite', 'dash-rewrite', 'ws-proxy', 'pna'],
  });

  const requestHandler = createHttpProxyHandler({
    targetOrigin,
    allowedTargetOrigins,
    cors,
    tokenHeaderName: config.tokenHeaderName ?? null,
    upstreamTimeoutMs: config.upstreamTimeoutMs ?? 30_000,
    retryAttempts: config.retryAttempts ?? 1,
    circuitBreaker,
    getHealth,
    getFallbackBaseUrl: () => fallbackBaseUrl,
  });

  const server = http.createServer(requestHandler);
  attachWebSocketProxy(server, {
    targetOrigin,
    allowedTargetOrigins,
    allowedOrigins: cors.allowedOrigins,
    tokenHeaderName: config.tokenHeaderName ?? null,
    upstreamTimeoutMs: config.upstreamTimeoutMs ?? 30_000,
    circuitBreaker,
  });

  return {
    server,
    getHealth,
    setBoundAddress: (host: string, port: number) => {
      const displayHost = host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host;
      fallbackBaseUrl = `http://${displayHost}:${port}`;
    },
  };
};

/** Starts the gateway server on `host:port` (pass `port: 0` for ephemeral test binding). */
export const startGatewayServer = async (options: StartGatewayOptions): Promise<GatewayHandle> => {
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? DEFAULT_BRIDGE_PORT;
  const created = createGatewayServer(options);

  await new Promise<void>((resolve, reject) => {
    created.server.once('error', reject);
    created.server.listen(port, host, () => {
      created.server.off('error', reject);
      resolve();
    });
  });

  const addr = created.server.address();
  const boundPort = addr && typeof addr === 'object' ? addr.port : port;
  created.setBoundAddress(host, boundPort);
  const displayHost = host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host;
  const baseUrl = `http://${displayHost}:${boundPort}`;

  return Object.freeze({
    server: created.server,
    port: boundPort,
    baseUrl,
    getHealth: created.getHealth,
    close: () =>
      new Promise<void>((resolve, reject) => {
        created.server.closeIdleConnections?.();
        created.server.close((err) => (err ? reject(err) : resolve()));
      }),
  });
};
