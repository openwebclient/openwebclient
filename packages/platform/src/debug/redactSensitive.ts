const SENSITIVE_RE =
  /token|secret|password|passwd|auth|cookie|api_?key|credential|private_?key|session_?id|drm|kms|bearer|refresh/i;
const MAX_DEPTH = 12;

/** Returns true when `key` matches a built-in or extra sensitive pattern (case-insensitive). */
export function isSensitiveKey(key: string, extra?: readonly string[]): boolean {
  const compact = key.replace(/[-_]/g, '');
  if (SENSITIVE_RE.test(key) || SENSITIVE_RE.test(compact)) return true;
  if (!extra) return false;
  const lower = key.toLowerCase();
  const compactLower = compact.toLowerCase();
  return extra.some((raw) => {
    const p = raw.toLowerCase();
    return p.length > 0 && (lower.includes(p) || compactLower.includes(p.replace(/[-_]/g, '')));
  });
}

function setKey(out: Record<string, unknown>, key: string, val: unknown): void {
  if (key !== '__proto__') out[key] = val;
}

function clone(
  value: unknown,
  extra: readonly string[] | undefined,
  seen: WeakSet<object>,
  depth: number,
): unknown {
  if (value === null || typeof value !== 'object') {
    return typeof value === 'function' ? '[Function]' : value;
  }
  if (seen.has(value)) return '[Circular]';
  if (depth > MAX_DEPTH) return '[MaxDepth]';
  if (value instanceof Date) return value.toISOString();
  if (value instanceof RegExp) return String(value);
  if (value instanceof Error) return Object.freeze({ name: value.name, message: value.message });

  seen.add(value);
  try {
    const next = depth + 1;
    if (Array.isArray(value)) {
      return Object.freeze(value.map((item: unknown) => clone(item, extra, seen, next)));
    }

    if (value instanceof Set) {
      return Object.freeze([...value].map((item: unknown) => clone(item, extra, seen, next)));
    }

    const out: Record<string, unknown> = {};
    if (value instanceof Map) {
      for (const [k, v] of value) {
        const key = String(k);
        setKey(out, key, isSensitiveKey(key, extra) ? '[REDACTED]' : clone(v, extra, seen, next));
      }

      return Object.freeze(out);
    }

    for (const key of Object.keys(value)) {
      setKey(
        out,
        key,
        isSensitiveKey(key, extra) ? '[REDACTED]' : clone(Reflect.get(value, key), extra, seen, next),
      );
    }
    return Object.freeze(out);
  } finally {
    seen.delete(value);
  }
}

/**
 * Recursively deep-clones `value`, redacts sensitive keys to `'[REDACTED]'`, guards against
 * circular references and depth limits, and freezes all cloned containers.
 */
export function redactSensitiveValue<T>(value: T, extraSensitiveKeys?: readonly string[]): unknown {
  return clone(value, extraSensitiveKeys, new WeakSet<object>(), 0);
}
