import {
  findEmbeddedSecretPath,
  isNonPrimitiveSecretValue,
  isPlainRecord,
  isSecretKeyName,
  isSecretStringValue,
  isSensitiveKey,
  scrubInlineSecrets,
} from './secretPatterns.ts';
import type { RedactSensitiveOptions } from './types.ts';

export {
  findEmbeddedSecretPath,
  isSecretKeyName,
  isSecretStringValue,
  isSensitiveKey,
  scrubInlineSecrets,
};

const DEFAULT_MAX_CLONE_DEPTH = 12;

const setSafeKey = (out: Record<string, unknown>, key: string, val: unknown): void => {
  if (key !== '__proto__') out[key] = val;
};

const isStringArray = (v: readonly string[] | RedactSensitiveOptions): v is readonly string[] => Array.isArray(v);

const resolveRedactOptions = (
  extraOrOptions?: readonly string[] | RedactSensitiveOptions,
): { readonly extra: readonly string[] | undefined; readonly maxDepth: number } => {
  if (!extraOrOptions) return { extra: undefined, maxDepth: DEFAULT_MAX_CLONE_DEPTH };
  if (isStringArray(extraOrOptions)) return { extra: extraOrOptions, maxDepth: DEFAULT_MAX_CLONE_DEPTH };
  return {
    extra: extraOrOptions.extraSensitiveKeys,
    maxDepth: extraOrOptions.maxDepth ?? DEFAULT_MAX_CLONE_DEPTH,
  };
};

const cloneDebugValue = (
  value: unknown,
  extra: readonly string[] | undefined,
  maxDepth: number,
  seen: WeakSet<object>,
  depth: number,
): unknown => {
  if (typeof value === 'string') return isSecretStringValue(value) ? '[REDACTED]' : scrubInlineSecrets(value);
  if (value === null || typeof value !== 'object') return typeof value === 'function' ? '[Function]' : value;
  if (seen.has(value)) return '[Circular]';
  if (depth > maxDepth) return '[MaxDepth]';

  if (value instanceof Date) return value.toISOString();
  if (value instanceof RegExp) return String(value);
  if (value instanceof Error) return Object.freeze({ name: value.name, message: scrubInlineSecrets(value.message) });

  seen.add(value);
  try {
    const next = depth + 1;
    if (Array.isArray(value)) return Object.freeze(value.map((item: unknown) => cloneDebugValue(item, extra, maxDepth, seen, next)));
    if (value instanceof Set) return Object.freeze([...value].map((item: unknown) => cloneDebugValue(item, extra, maxDepth, seen, next)));

    const out: Record<string, unknown> = {};
    if (value instanceof Map) {
      for (const [k, v] of value) {
        const key = String(k);
        setSafeKey(out, key, isSensitiveKey(key, extra) ? '[REDACTED]' : cloneDebugValue(v, extra, maxDepth, seen, next));
      }
      return Object.freeze(out);
    }

    for (const [key, entry] of Object.entries(value)) {
      setSafeKey(out, key, isSensitiveKey(key, extra) ? '[REDACTED]' : cloneDebugValue(entry, extra, maxDepth, seen, next));
    }
    return Object.freeze(out);
  } finally {
    seen.delete(value);
  }
};

/** Recursively clones `value`, redacts debug-sensitive keys and inline tokens to `[REDACTED]`, and freezes containers. */
export const redactSensitiveValue = <T>(
  value: T,
  extraOrOptions?: readonly string[] | RedactSensitiveOptions,
): unknown => {
  const { extra, maxDepth } = resolveRedactOptions(extraOrOptions);
  return cloneDebugValue(value, extra, maxDepth, new WeakSet<object>(), 0);
};

/** Deterministically clones config objects with sorted keys and secret values redacted to `[REDACTED]`. */
export const redactSensitiveConfigFields = (value: unknown, seen = new WeakSet<object>()): unknown => {
  if (typeof value === 'string') return isSecretStringValue(value) ? '[REDACTED]' : scrubInlineSecrets(value);
  if (Array.isArray(value)) {
    if (seen.has(value)) return '[Circular]';
    seen.add(value);
    const out = Object.freeze(value.map((item) => redactSensitiveConfigFields(item, seen)));
    seen.delete(value);
    return out;
  }

  if (!isPlainRecord(value)) return value;
  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    const raw = value[key];
    setSafeKey(
      out,
      key,
      isSecretKeyName(key) && isNonPrimitiveSecretValue(raw) ? '[REDACTED]' : redactSensitiveConfigFields(raw, seen),
    );
  }

  seen.delete(value);
  return Object.freeze(out);
};
