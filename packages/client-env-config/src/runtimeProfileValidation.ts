import type {
  BackendEnvironmentLevel,
  CanonicalBackendEnvId,
  ServerConnectionProfile,
} from '@openwebclient/data-types';
import {
  BACKEND_ENV_LEVELS,
  CANONICAL_BACKEND_ENVS,
  CANONICAL_CLIENT_ENVS,
} from './defaults.ts';
import { assertNoEmbeddedSecrets } from './envAllowlist.ts';
import { getClientEnvForUrl } from './resolver.ts';
import { ClientEnvConfigError } from './validators.ts';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/** Mapping from runtime profile environment level to canonical backend environment tier. */
export const BACKEND_ENV_LEVEL_MAP: Readonly<Record<BackendEnvironmentLevel, CanonicalBackendEnvId>> =
  /*#__PURE__*/ Object.freeze({
    [BACKEND_ENV_LEVELS.LOCAL]: CANONICAL_BACKEND_ENVS.DEV,
    [BACKEND_ENV_LEVELS.DEV]: CANONICAL_BACKEND_ENVS.DEV,
    [BACKEND_ENV_LEVELS.PR]: CANONICAL_BACKEND_ENVS.STG,
    [BACKEND_ENV_LEVELS.UAT]: CANONICAL_BACKEND_ENVS.PREPROD,
    [BACKEND_ENV_LEVELS.PROD]: CANONICAL_BACKEND_ENVS.PROD,
  });

/** Validates HTTPS/local transport, forbids embedded credentials, and checks optional host allowlist. */
export const validateRuntimeEndpointUrl = (
  rawUrl: string,
  field: string,
  allowedHosts?: ReadonlyArray<string>,
): string => {
  let parsed: URL;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', `Malformed URL at "${field}"`);
  }

  if (parsed.username || parsed.password) {
    throw new ClientEnvConfigError('SECRET_LEAK_BLOCKED', `Embedded credentials are forbidden at "${field}"`);
  }

  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && LOOPBACK_HOSTS.has(host))) {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', `HTTPS required for non-local host at "${field}"`);
  }

  if (allowedHosts && allowedHosts.length > 0) {
    const allowed = new Set(allowedHosts.map((h) => h.trim().toLowerCase()));
    if (!allowed.has(host)) {
      throw new ClientEnvConfigError('INVALID_OVERRIDE', `Host "${host}" is not in allowedHosts`);
    }
  }

  return parsed.toString().replace(/\/+$/, '');
};

/** Validates secret-hygiene and endpoint rules for a `ServerConnectionProfile` and returns a frozen copy. */
export const normalizeServerConnectionProfile = (
  profile: ServerConnectionProfile,
  allowedHosts?: ReadonlyArray<string>,
): ServerConnectionProfile => {
  assertNoEmbeddedSecrets(profile, 'serverProfile');
  if (!profile.id.trim() || !profile.name.trim()) {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', 'ServerConnectionProfile requires non-empty id and name');
  }

  const serverUrl = validateRuntimeEndpointUrl(profile.serverUrl, 'serverUrl', allowedHosts);
  let middlewareUrl: string | undefined;

  if (profile.viaMiddleware) {
    if (!profile.middlewareUrl) {
      throw new ClientEnvConfigError('SCHEMA_VIOLATION', 'middlewareUrl required when viaMiddleware=true');
    }
    middlewareUrl = validateRuntimeEndpointUrl(profile.middlewareUrl, 'middlewareUrl', allowedHosts);
  } else if (profile.middlewareUrl) {
    middlewareUrl = validateRuntimeEndpointUrl(profile.middlewareUrl, 'middlewareUrl', allowedHosts);
  }

  return Object.freeze({
    id: profile.id.trim(),
    name: profile.name.trim(),
    providerKind: profile.providerKind,
    serverUrl,
    viaMiddleware: Boolean(profile.viaMiddleware),
    env: profile.env,
    ...(middlewareUrl ? { middlewareUrl } : {}),
    ...(profile.lastConnectedAt ? { lastConnectedAt: profile.lastConnectedAt } : {}),
    ...(profile.defaultThemeId?.trim() ? { defaultThemeId: profile.defaultThemeId.trim() } : {}),
    ...(profile.defaultDisplayMode?.trim() ? { defaultDisplayMode: profile.defaultDisplayMode.trim() } : {}),
    ...(typeof profile.autoApplyPresentation === 'boolean' ? { autoApplyPresentation: profile.autoApplyPresentation } : {}),
  });
};

/** Infers a `BackendEnvironmentLevel` from a browser/runtime URL using `getClientEnvForUrl`. */
export const inferBackendEnvLevel = (href?: string | null): BackendEnvironmentLevel => {
  const clientEnv = getClientEnvForUrl(undefined, { href: href ?? null, fallbackClientEnv: CANONICAL_CLIENT_ENVS.STG });
  if (clientEnv === CANONICAL_CLIENT_ENVS.LOCAL) return BACKEND_ENV_LEVELS.LOCAL;
  if (clientEnv === CANONICAL_CLIENT_ENVS.DEV) return BACKEND_ENV_LEVELS.DEV;
  if (clientEnv === CANONICAL_CLIENT_ENVS.SBX || clientEnv === CANONICAL_CLIENT_ENVS.STG) return BACKEND_ENV_LEVELS.PR;
  if (clientEnv === CANONICAL_CLIENT_ENVS.PREPROD) return BACKEND_ENV_LEVELS.UAT;
  return BACKEND_ENV_LEVELS.PROD;
};
