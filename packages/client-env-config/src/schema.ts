import {
  CLIENT_ENV_CONFIG_JSON_SCHEMA,
  CLIENT_ENV_CONFIG_SCHEMA_VERSION,
} from '@openwebclient/backend-contract/envDefaults';
import type { OpenClientEnvConfig, ResolvedClientEnvConfig } from '@openwebclient/data-types/env';
import { isRecord } from '@openwebclient/primitives/guards';
import { assertNoEmbeddedSecrets, redactSensitiveFields } from './envAllowlist.ts';
import { ClientEnvConfigError } from './validators.ts';

export { CLIENT_ENV_CONFIG_JSON_SCHEMA, CLIENT_ENV_CONFIG_SCHEMA_VERSION };

const assertHttpUrl = (value: unknown, fieldPath: string): void => {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', `Expected non-empty URL at "${fieldPath}"`);
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', `Malformed URL "${value}" at "${fieldPath}"`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', `Unsupported protocol "${parsed.protocol}" at "${fieldPath}"`);
  }
};

/** Narrows `config` to `OpenClientEnvConfig` after checking schema bounds and secret absence. */
export function assertValidEnvConfigSchema(config: unknown): asserts config is OpenClientEnvConfig {
  if (!isRecord(config)) throw new ClientEnvConfigError('SCHEMA_VIOLATION', 'Env config must be a plain object');
  assertNoEmbeddedSecrets(config);

  const providers = config['providers'];
  const deployments = config['deployments'];
  const defaults = config['defaults'];
  const servers = config['servers'];
  if (!isRecord(providers) || !isRecord(deployments) || !isRecord(defaults) || !Array.isArray(servers)) {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', 'Missing required providers, deployments, servers, or defaults');
  }

  const jf = providers['jellyfin'];
  const ott = providers['ott'];
  const plat = providers['platform'];
  if (!isRecord(jf) || !isRecord(ott) || !isRecord(plat)) {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', 'Missing jellyfin, ott, or platform provider section');
  }

  assertHttpUrl(jf['serverUrl'], 'providers.jellyfin.serverUrl');
  assertHttpUrl(ott['baseUrl'], 'providers.ott.baseUrl');
  assertHttpUrl(plat['securityPlaneBaseUrl'], 'providers.platform.securityPlaneBaseUrl');
  assertHttpUrl(plat['jwksUrl'], 'providers.platform.jwksUrl');

  if (plat['opsSignalsEndpointUrl'] !== null && plat['opsSignalsEndpointUrl'] !== undefined) {
    assertHttpUrl(plat['opsSignalsEndpointUrl'], 'providers.platform.opsSignalsEndpointUrl');
  }

  const sampleRate = plat['metricsSampleRate'];
  if (typeof sampleRate !== 'number' || Number.isNaN(sampleRate) || sampleRate < 0 || sampleRate > 1) {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', 'metricsSampleRate must be within [0, 1]');
  }
  const dismissMs = defaults['notificationAutoDismissMs'];
  const playheadMs = defaults['playheadUpdateIntervalMs'];
  if (typeof dismissMs !== 'number' || dismissMs < 0 || typeof playheadMs !== 'number' || playheadMs <= 0) {
    throw new ClientEnvConfigError('SCHEMA_VIOLATION', 'Invalid timing defaults in env config');
  }

  for (const [surfaceId, surface] of Object.entries(deployments)) {
    if (!isRecord(surface)) throw new ClientEnvConfigError('SCHEMA_VIOLATION', `Invalid deployment entry "${surfaceId}"`);
    assertHttpUrl(surface['canonicalOrigin'], `deployments.${surfaceId}.canonicalOrigin`);
    if (typeof surface['themeStorageKey'] !== 'string' || !surface['themeStorageKey']) {
      throw new ClientEnvConfigError('SCHEMA_VIOLATION', `Missing themeStorageKey at deployments.${surfaceId}`);
    }
  }

  for (const srv of servers) {
    if (!isRecord(srv) || (srv['flavor'] !== 'jellyfin' && srv['flavor'] !== 'ott')) {
      throw new ClientEnvConfigError('SCHEMA_VIOLATION', 'Invalid server profile entry in servers');
    }
    assertHttpUrl(srv['url'], 'servers[].url');
  }
}

/** Validates an unknown payload as `OpenClientEnvConfig`, failing closed on schema or secret errors. */
export const validateEnvConfigSchema = (config: unknown): OpenClientEnvConfig => {
  assertValidEnvConfigSchema(config);
  return config;
};

/** Deterministically serializes resolved config with sorted keys, `schemaVersion`, and redacted secrets. */
export const serializeResolvedConfig = <TConfig>(resolved: ResolvedClientEnvConfig<TConfig>): string => {
  assertNoEmbeddedSecrets(resolved);
  return JSON.stringify(redactSensitiveFields(resolved), null, 2);
};
