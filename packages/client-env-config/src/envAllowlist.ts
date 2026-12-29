import { DEFAULT_ENV_ALLOWLIST } from '@openwebclient/backend-contract/envDefaults';
import {
  findEmbeddedSecretPath,
  isSecretKeyName,
  isSecretStringValue,
  redactSensitiveConfigFields,
} from '@openwebclient/core/security';
import type { RuntimeEnvSignals } from '@openwebclient/data-types/env';
import { ClientEnvConfigError } from './validators.ts';

export { DEFAULT_ENV_ALLOWLIST };

/** Rejects secret-shaped keys or token-like strings anywhere inside client-bound config payloads. */
export const assertNoEmbeddedSecrets = (value: unknown, label = 'config'): void => {
  const hit = findEmbeddedSecretPath(value, label);
  if (hit) {
    throw new ClientEnvConfigError('SECRET_LEAK_BLOCKED', `Secret entry "${hit}" cannot be embedded in client config`);
  }
};

/** Returns an immutable clone of `value` with sorted keys and secret values replaced by `[REDACTED]`. */
export const redactSensitiveFields = (value: unknown): unknown => {
  return redactSensitiveConfigFields(value);
};

/** Extracts explicitly injected env overrides through a strict allowlist without reading ambient `process.env`. */
export const extractAllowlistedEnvSignals = (
  envSource: Readonly<Record<string, string | undefined>>,
  options: {
    readonly allowlist?: ReadonlyArray<string>;
    readonly strict?: boolean;
    readonly href?: string | null;
  } = {},
): RuntimeEnvSignals & { readonly extras: Readonly<Record<string, string>> } => {
  const allowSet = new Set(options.allowlist ?? DEFAULT_ENV_ALLOWLIST);
  const strict = options.strict ?? false;
  const extras: Record<string, string> = {};

  for (const [key, rawVal] of Object.entries(envSource)) {
    if (rawVal === undefined || rawVal === '') continue;
    if (isSecretKeyName(key) || isSecretStringValue(rawVal)) {
      throw new ClientEnvConfigError('SECRET_LEAK_BLOCKED', `Refusing secret env key "${key}" in client allowlist`);
    }
    if (!allowSet.has(key)) {
      if (strict) {
        throw new ClientEnvConfigError('INVALID_OVERRIDE', `Unallowlisted env key "${key}" rejected in strict mode`);
      }
      continue;
    }
    extras[key] = rawVal.trim();
  }

  return Object.freeze({
    ...(options.href !== undefined ? { href: options.href } : {}),
    ...(extras['OPENCLIENT_CLIENT_ENV'] ? { clientEnvOverride: extras['OPENCLIENT_CLIENT_ENV'] } : {}),
    ...(extras['OPENCLIENT_BACKEND_ENV'] ? { backendEnvOverride: extras['OPENCLIENT_BACKEND_ENV'] } : {}),
    extras: Object.freeze(extras),
  });
};
