import { isRecord } from './guards.ts';

const DEBUG_SENSITIVE_RE =
  /token|secret|password|passwd|auth|cookie|api_?key|credential|private_?key|session_?id|drm|kms|bearer|refresh/i;
const CONFIG_SECRET_KEY_RE =
  /(?:secret|token|password|passwd|private[_-]?key|api[_-]?key|credential|auth[_-]?header|aws_secret)/i;
const SECRET_VALUE_RE =
  /^(?:gh[ps]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|npm_[A-Za-z0-9]{20,}|Bearer\s+\S{12,})/;
const MAX_CLONE_DEPTH = 12;

/** Returns `true` when `key` matches a built-in or custom debug-redaction pattern (case-insensitive). */
export const isSensitiveKey = (key: string, extra?: readonly string[]): boolean => {
  const compact = key.replace(/[-_]/g, '');
  if (DEBUG_SENSITIVE_RE.test(key) || DEBUG_SENSITIVE_RE.test(compact)) return true;
  if (!extra) return false;

  const lower = key.toLowerCase();
  const compactLower = compact.toLowerCase();
  return extra.some((raw) => {
    const p = raw.toLowerCase();
    return p.length > 0 && (lower.includes(p) || compactLower.includes(p.replace(/[-_]/g, '')));
  });
};

/** Returns `true` when `key` matches a strict config-secret key pattern (tokens, passwords, keys). */
export const isSecretKeyName = (key: string): boolean => {
  return CONFIG_SECRET_KEY_RE.test(key);
};

/** Returns `true` when `value` matches a known token or credential string prefix. */
export const isSecretStringValue = (value: string): boolean => {
  return SECRET_VALUE_RE.test(value.trim());
};

const isNonPrimitiveSecretValue = (entry: unknown): boolean => {
  return (
    typeof entry !== 'boolean' &&
    typeof entry !== 'number' &&
    entry !== undefined &&
    entry !== null &&
    entry !== '' &&
    !isRecord(entry) &&
    !Array.isArray(entry)
  );
};

const scanEmbeddedSecrets = (value: unknown, path: string, seen: WeakSet<object>): string | null => {
  if (typeof value === 'string') return isSecretStringValue(value) ? path : null;

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const hit = scanEmbeddedSecrets(value[i], `${path}[${i}]`, seen);
      if (hit) return hit;
    }
    return null;
  }

  if (!isRecord(value) || seen.has(value)) return null;
  seen.add(value);

  for (const [key, entry] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key;
    if (isSecretKeyName(key) && isNonPrimitiveSecretValue(entry)) return childPath;
    const hit = scanEmbeddedSecrets(entry, childPath, seen);
    if (hit) return hit;
  }
  return null;
};

/** Returns the first dotted key path where a secret-shaped key or token string appears, or `null`. */
export const findEmbeddedSecretPath = (value: unknown, rootLabel = 'config'): string | null => {
  return scanEmbeddedSecrets(value, rootLabel, new WeakSet<object>());
};

const setSafeKey = (out: Record<string, unknown>, key: string, val: unknown): void => {
  if (key !== '__proto__') out[key] = val;
};

const cloneDebugValue = (value: unknown, extra: readonly string[] | undefined, seen: WeakSet<object>, depth: number): unknown => {
  if (value === null || typeof value !== 'object') return typeof value === 'function' ? '[Function]' : value;
  if (seen.has(value)) return '[Circular]';
  if (depth > MAX_CLONE_DEPTH) return '[MaxDepth]';
  if (value instanceof Date) return value.toISOString();
  if (value instanceof RegExp) return String(value);
  if (value instanceof Error) return Object.freeze({ name: value.name, message: value.message });

  seen.add(value);
  try {
    const next = depth + 1;
    if (Array.isArray(value)) return Object.freeze(value.map((item: unknown) => cloneDebugValue(item, extra, seen, next)));
    if (value instanceof Set) return Object.freeze([...value].map((item: unknown) => cloneDebugValue(item, extra, seen, next)));

    const out: Record<string, unknown> = {};
    if (value instanceof Map) {
      for (const [k, v] of value) {
        const key = String(k);
        setSafeKey(out, key, isSensitiveKey(key, extra) ? '[REDACTED]' : cloneDebugValue(v, extra, seen, next));
      }
      return Object.freeze(out);
    }

    for (const key of Object.keys(value)) {
      setSafeKey(out, key, isSensitiveKey(key, extra) ? '[REDACTED]' : cloneDebugValue(Reflect.get(value, key), extra, seen, next));
    }
    return Object.freeze(out);
  } finally {
    seen.delete(value);
  }
};

/** Recursively clones `value`, redacts debug-sensitive keys to `[REDACTED]`, and freezes containers. */
export const redactSensitiveValue = <T>(value: T, extraSensitiveKeys?: readonly string[]): unknown => {
  return cloneDebugValue(value, extraSensitiveKeys, new WeakSet<object>(), 0);
};

/** Deterministically clones config objects with sorted keys and secret values redacted to `[REDACTED]`. */
export const redactSensitiveConfigFields = (value: unknown): unknown => {
  if (typeof value === 'string') return isSecretStringValue(value) ? '[REDACTED]' : value;
  if (Array.isArray(value)) return Object.freeze(value.map((item) => redactSensitiveConfigFields(item)));
  if (!isRecord(value)) return value;

  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    const raw = value[key];
    setSafeKey(
      out,
      key,
      isSecretKeyName(key) && isNonPrimitiveSecretValue(raw) ? '[REDACTED]' : redactSensitiveConfigFields(raw),
    );
  }

  return Object.freeze(out);
};
