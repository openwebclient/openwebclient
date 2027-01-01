import {
  CANONICAL_BACKEND_ENVS,
  CANONICAL_CLIENT_ENVS,
} from '@openwebclient/primitives/env';
import { chooseClientEnvConfig } from '@openwebclient/client-env-config';
import type {
  BackendEnvId,
  ClientEnvId,
  ClientEnvToBackendEnvMap,
  OpenClientRootEnvConfig,
  RuntimeEnvSignals,
  UrlToClientEnvMap,
} from '@openwebclient/client-env-config/types';

/** Frozen environment tiers supported by `@openwebclient/backend-ott` for `openclient-security-plane`. */
export const OTT_ENV_TIERS = /*#__PURE__*/ Object.freeze({
  DEV: 'dev',
  PR: 'pr',
  UAT: 'uat',
  PROD: 'prod',
} as const);

/** Union of supported OTT cloud deployment environment tiers. */
export type OttEnvTier = (typeof OTT_ENV_TIERS)[keyof typeof OTT_ENV_TIERS];

const OTT_ENV_TIER_VALUES: ReadonlySet<string> = new Set(Object.values(OTT_ENV_TIERS));

/** Runtime type guard verifying whether `value` is a valid `OttEnvTier`. */
export const isOttEnvTier = (value: unknown): value is OttEnvTier =>
  typeof value === 'string' && OTT_ENV_TIER_VALUES.has(value);

const TIER_TO_ENV_OVERRIDES: Readonly<
  Record<OttEnvTier, { readonly clientEnv: ClientEnvId; readonly backendEnv: BackendEnvId }>
> = Object.freeze({
  [OTT_ENV_TIERS.DEV]: {
    clientEnv: CANONICAL_CLIENT_ENVS.DEV,
    backendEnv: CANONICAL_BACKEND_ENVS.DEV,
  },
  [OTT_ENV_TIERS.PR]: {
    clientEnv: CANONICAL_CLIENT_ENVS.SBX,
    backendEnv: CANONICAL_BACKEND_ENVS.STG,
  },
  [OTT_ENV_TIERS.UAT]: {
    clientEnv: CANONICAL_CLIENT_ENVS.PREPROD,
    backendEnv: CANONICAL_BACKEND_ENVS.PREPROD,
  },
  [OTT_ENV_TIERS.PROD]: {
    clientEnv: CANONICAL_CLIENT_ENVS.PROD,
    backendEnv: CANONICAL_BACKEND_ENVS.PROD,
  },
});

const BACKEND_ENV_TO_TIER: Readonly<Record<string, OttEnvTier>> = Object.freeze({
  [CANONICAL_BACKEND_ENVS.DEV]: OTT_ENV_TIERS.DEV,
  [CANONICAL_BACKEND_ENVS.STG]: OTT_ENV_TIERS.PR,
  [CANONICAL_BACKEND_ENVS.PREPROD]: OTT_ENV_TIERS.UAT,
  [CANONICAL_BACKEND_ENVS.PROD]: OTT_ENV_TIERS.PROD,
});

/** Options for resolving OTT base URLs, client IDs, and security-plane JWKS endpoints. */
export interface ResolveOttEnvironmentOptions {
  readonly envTier?: OttEnvTier;
  readonly baseUrl?: string;
  readonly clientId?: string;
  readonly securityPlaneBaseUrl?: string;
  readonly jwksUrl?: string;
  readonly signals?: RuntimeEnvSignals;
  readonly rootConfig?: OpenClientRootEnvConfig;
  readonly urlToClientEnvMap?: UrlToClientEnvMap;
  readonly clientEnvToBackendEnvMap?: ClientEnvToBackendEnvMap;
  readonly failClosed?: boolean;
}

/** Resolved OTT cloud environment metadata including base URL and JWKS endpoint. */
export interface ResolvedOttEnvironment {
  readonly envTier: OttEnvTier;
  readonly clientEnv: ClientEnvId;
  readonly backendEnv: BackendEnvId;
  readonly baseUrl: string;
  readonly clientId: string;
  readonly securityPlaneBaseUrl: string;
  readonly jwksUrl: string;
  readonly source: 'override' | 'url-rule' | 'fallback';
}

const stripTrailingSlashes = (url: string): string => url.replace(/\/+$/, '');

/** Resolves OTT API base URL, client ID, security-plane URL, and JWKS endpoint via `@openwebclient/client-env-config`. */
export const resolveOttEnvironment = (
  options: ResolveOttEnvironmentOptions = {},
): ResolvedOttEnvironment => {
  if (options.envTier !== undefined && !isOttEnvTier(options.envTier)) {
    throw new Error(`Unsupported OTT environment tier "${String(options.envTier)}". Expected one of: dev, pr, uat, prod.`);
  }

  const tierOverrides = options.envTier ? TIER_TO_ENV_OVERRIDES[options.envTier] : undefined;
  const mergedSignals: RuntimeEnvSignals = {
    ...options.signals,
    ...(tierOverrides
      ? {
          clientEnvOverride: tierOverrides.clientEnv,
          backendEnvOverride: tierOverrides.backendEnv,
        }
      : {}),
  };

  const resolved = chooseClientEnvConfig({
    ...(options.rootConfig ? { rootConfig: options.rootConfig } : {}),
    ...(options.urlToClientEnvMap ? { urlToClientEnvMap: options.urlToClientEnvMap } : {}),
    ...(options.clientEnvToBackendEnvMap ? { clientEnvToBackendEnvMap: options.clientEnvToBackendEnvMap } : {}),
    failClosed: options.failClosed ?? false,
    signals: mergedSignals,
  });

  const envTier: OttEnvTier =
    options.envTier ??
    BACKEND_ENV_TO_TIER[resolved.currentBackendEnv] ??
    OTT_ENV_TIERS.PR;

  return Object.freeze({
    envTier,
    clientEnv: resolved.currentClientEnv,
    backendEnv: resolved.currentBackendEnv,
    baseUrl: stripTrailingSlashes(options.baseUrl ?? resolved.config.providers.ott.baseUrl),
    clientId: options.clientId ?? resolved.config.providers.ott.clientId,
    securityPlaneBaseUrl: stripTrailingSlashes(
      options.securityPlaneBaseUrl ?? resolved.config.providers.platform.securityPlaneBaseUrl,
    ),
    jwksUrl: options.jwksUrl ?? resolved.config.providers.platform.jwksUrl,
    source: resolved.source,
  });
};
