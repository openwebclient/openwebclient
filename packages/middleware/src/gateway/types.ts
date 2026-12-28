import type http from 'node:http';
import type { CircuitBreakerPolicy, GatewayHealthPayload } from '../protocol/index.ts';

/** CORS and Chrome Private Network Access configuration for the gateway. */
export interface GatewayCorsConfig {
  readonly allowedOrigins: readonly string[];
  readonly allowCredentials?: boolean;
  readonly allowPrivateNetwork?: boolean;
  readonly extraAllowHeaders?: readonly string[];
}

/** Runtime configuration for `createGatewayServer` and `startGatewayServer`. */
export interface GatewayConfig {
  readonly targetOrigin: string;
  readonly allowedTargetOrigins?: readonly string[];
  readonly allowedOrigins?: readonly string[];
  readonly allowPrivateNetwork?: boolean;
  readonly allowCredentials?: boolean;
  readonly tokenHeaderName?: string | null;
  readonly upstreamTimeoutMs?: number;
  readonly retryAttempts?: number;
  readonly circuitBreaker?: Partial<CircuitBreakerPolicy>;
  readonly version?: string;
  readonly now?: () => number;
}

/** Active gateway server handle with lifecycle and health inspection methods. */
export interface GatewayHandle {
  readonly server: http.Server;
  readonly port: number;
  readonly baseUrl: string;
  readonly getHealth: () => GatewayHealthPayload;
  readonly close: () => Promise<void>;
}

/** Options accepted by `startGatewayServer` extending `GatewayConfig` with bind host/port. */
export interface StartGatewayOptions extends GatewayConfig {
  readonly port?: number;
  readonly host?: string;
}
