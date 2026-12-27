import { isRecord } from '@openwebclient/core';
import type { RuntimeEnvSignals } from './types.ts';
import { ClientEnvConfigError } from './validators.ts';

/** Strict allowlist of public, non-secret env keys accepted by `extractAllowlistedEnvSignals`. */
export const DEFAULT_ENV_ALLOWLIST: ReadonlyArray<string> = Object.freeze([
  'OPENCLIENT_CLIENT_ENV',
  'OPENCLIENT_BACKEND_ENV',
  'OPENCLIENT_BACKEND_MODE',
  'OPENCLIENT_SERVER_URL',
  'OPENCLIENT_UI_MODE',
  'OPENCLIENT_OPS_SIGNALS_URL',
  'OPENCLIENT_SECURITY_PLANE_URL',
]);

const SECRET_KEY_RE = /(?:secret|token|password|passwd|private[_-]?key|api[_-]?key|credential|auth[_-]?header|aws_secret)/i;
const SECRET_VALUE_RE = /^(?:gh[ps]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|npm_[A-Za-z0-9]{20,}|Bearer\s+\S{12,})/;

function scanSecrets(value: unknown, path: string, seen: WeakSet<object>): void {
  if (typeof value === 'string') {
    if (SECRET_VALUE_RE.test(value.trim())) {
      throw new ClientEnvConfigError('SECRET_LEAK_BLOCKED', `Secret-shaped string blocked at "${path}"`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanSecrets(item, `${path}[${idx}]`, seen));
    return;
  }

  if (!isRecord(value) || seen.has(value)) return;
  seen.add(value);

  for (const [key, entry] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key;
    const isSecretHolder = typeof entry !== 'boolean' && typeof entry !== 'number' && entry !== undefined && entry !== null && entry !== '';
    if (SECRET_KEY_RE.test(key) && isSecretHolder && !isRecord(entry) && !Array.isArray(entry)) {
      throw new ClientEnvConfigError('SECRET_LEAK_BLOCKED', `Secret key "${childPath}" cannot be embedded in client config`);
    }
    scanSecrets(entry, childPath, seen);
  }
}

/** Rejects secret-shaped keys or token-like strings anywhere inside client-bound config payloads. */
export function assertNoEmbeddedSecrets(value: unknown, label = 'config'): void {
  scanSecrets(value, label, new WeakSet());
}

/** Returns an immutable clone of `value` with secret-shaped keys/values replaced by `[REDACTED]`. */
export function redactSensitiveFields(value: unknown): unknown {
  if (typeof value === 'string') return SECRET_VALUE_RE.test(value.trim()) ? '[REDACTED]' : value;
  if (Array.isArray(value)) return Object.freeze(value.map((item) => redactSensitiveFields(item)));
  if (!isRecord(value)) return value;

  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    const raw = value[key];
    const isSecretHolder = typeof raw !== 'boolean' && typeof raw !== 'number' && raw !== undefined && raw !== null && raw !== '' && !isRecord(raw) && !Array.isArray(raw);
    out[key] = SECRET_KEY_RE.test(key) && isSecretHolder
      ? '[REDACTED]'
      : redactSensitiveFields(raw);
  }

  return Object.freeze(out);
}

/** Extracts explicitly injected env overrides through a strict allowlist without reading ambient `process.env`. */
export function extractAllowlistedEnvSignals(
  envSource: Readonly<Record<string, string | undefined>>,
  options: {
    readonly allowlist?: ReadonlyArray<string>;
    readonly strict?: boolean;
    readonly href?: string | null;
  } = {},
): RuntimeEnvSignals & { readonly extras: Readonly<Record<string, string>> } {
  const allowSet = new Set(options.allowlist ?? DEFAULT_ENV_ALLOWLIST);
  const strict = options.strict ?? false;
  const extras: Record<string, string> = {};

  for (const [key, rawVal] of Object.entries(envSource)) {
    if (rawVal === undefined || rawVal === '') continue;
    if (SECRET_KEY_RE.test(key) || SECRET_VALUE_RE.test(rawVal.trim())) {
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
}
