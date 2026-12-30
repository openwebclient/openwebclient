const DEBUG_SENSITIVE_RE =
  /token|secret|password|passwd|auth|cookie|api_?key|credential|private_?key|session_?id|drm|kms|bearer|refresh|jwt/i;
const CONFIG_SECRET_KEY_RE =
  /(?:secret|token|password|passwd|private[_-]?key|api[_-]?key|credential|auth[_-]?header|aws_secret|cookie|jwt)/i;
const SECRET_VALUE_RE =
  /^(?:gh[ps]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|npm_[A-Za-z0-9]{20,}|Bearer\s+\S{12,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})/;
const INLINE_BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi;
const INLINE_JWT_RE = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g;
const INLINE_COOKIE_RE = /\b((?:set-)?cookie\s*[:=]\s*)([^\r\n]+)/gi;

/** Type guard for non-null plain object records. */
export const isPlainRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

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
export const isSecretKeyName = (key: string): boolean => CONFIG_SECRET_KEY_RE.test(key);

/** Returns `true` when `value` matches a known token, JWT, or credential string prefix. */
export const isSecretStringValue = (value: string): boolean => SECRET_VALUE_RE.test(value.trim());

/** Scrubs inline Bearer tokens, JWTs, and Cookie header values from unstructured log strings. */
export const scrubInlineSecrets = (text: string): string => {
  return text
    .replace(INLINE_BEARER_RE, 'Bearer [REDACTED]')
    .replace(INLINE_JWT_RE, '[REDACTED_JWT]')
    .replace(INLINE_COOKIE_RE, '$1[REDACTED]');
};

/** Returns `true` when a config entry holds a non-empty primitive secret value rather than a container/boolean. */
export const isNonPrimitiveSecretValue = (entry: unknown): boolean => {
  return (
    typeof entry !== 'boolean' &&
    typeof entry !== 'number' &&
    entry !== undefined &&
    entry !== null &&
    entry !== '' &&
    !isPlainRecord(entry) &&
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

  if (!isPlainRecord(value) || seen.has(value)) return null;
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
