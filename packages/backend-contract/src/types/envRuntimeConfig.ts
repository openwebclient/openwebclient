import type {
  BackendEnvId,
  CanonicalBackendEnvId,
  ClientEnvId,
  ClientEnvToBackendEnvMap,
  OpenClientEnvConfig,
  OpenClientRootEnvConfig,
  UrlToClientEnvMap,
} from './envConfig.ts';

/** Explicit runtime inputs evaluated dynamically without relying on module-scope ambient globals. */
export interface RuntimeEnvSignals {
  readonly href?: string | null;
  readonly clientEnvOverride?: string | null;
  readonly backendEnvOverride?: string | null;
}

/** Machine-readable error code emitted by `@openwebclient/client-env-config` validation failures. */
export type ClientEnvConfigErrorCode =
  | 'INVALID_CLIENT_ENV' | 'INVALID_BACKEND_ENV' | 'MISSING_CONFIG' | 'INVALID_OVERRIDE'
  | 'SCHEMA_VIOLATION' | 'SECRET_LEAK_BLOCKED' | 'INVALID_OVERLAY_SIGNATURE' | 'EXPIRED_OVERLAY';

/** Options controlling runtime environment evaluation, validation, and failure/fallback behavior. */
export interface ChooseClientEnvConfigOptions<TConfig = OpenClientEnvConfig> {
  readonly urlToClientEnvMap?: UrlToClientEnvMap;
  readonly clientEnvToBackendEnvMap?: ClientEnvToBackendEnvMap;
  readonly rootConfig?: OpenClientRootEnvConfig<TConfig>;
  readonly signals?: RuntimeEnvSignals;
  readonly fallbackEnv?: BackendEnvId;
  readonly failClosed?: boolean;
  readonly onWarning?: (warning: Error) => void;
}

/** Deterministic, schema-versioned resolution result produced by `chooseClientEnvConfig`. */
export interface ResolvedClientEnvConfig<TConfig = OpenClientEnvConfig> {
  readonly schemaVersion: '1.0.0';
  readonly config: TConfig;
  readonly currentClientEnv: ClientEnvId;
  readonly currentBackendEnv: BackendEnvId;
  readonly source: 'override' | 'url-rule' | 'fallback';
}

/** Runtime drop-in configuration injected via `window.__OPENCLIENT_CONFIG__` without rebuilding `dist/`. */
export interface OpenClientRuntimeConfig {
  readonly backendMode?: string;
  readonly serverUrl?: string;
  readonly uiMode?: 'web' | 'tv';
  readonly notificationAutoDismissMs?: number;
}

/** Resolved runtime backend mode, UI layout mode, and optional live server URL for browser bootstrap. */
export interface ResolvedRuntimeBootConfig {
  readonly mode: string;
  readonly serverUrl: string | null;
  readonly uiMode: 'web' | 'tv';
}

/** Inputs used to resolve initial backend mode and server URL with deterministic precedence. */
export interface ResolveRuntimeBootConfigInput {
  readonly search?: string;
  readonly origin?: string;
  readonly injectedConfig?: OpenClientRuntimeConfig | null;
  readonly ssrBackendMode?: string | null;
  readonly defaultMode?: 'jellyfin' | 'ott';
}

/** Signed runtime-config overlay envelope delivered over an untrusted or mutable edge channel. */
export interface SignedRuntimeConfigOverlay<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  readonly schemaVersion: '1.0.0';
  readonly algorithm: 'HMAC-SHA256';
  readonly env: CanonicalBackendEnvId;
  readonly issuedAt: string;
  readonly expiresAt?: string;
  readonly payload: TPayload;
  readonly signature: string;
}
