const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const isJsonOmitted = (value: unknown): boolean => {
  return value === undefined || typeof value === 'function' || typeof value === 'symbol';
};

const serializeCanonical = (value: unknown, seen: WeakSet<object>): string => {
  if (Array.isArray(value)) {
    if (seen.has(value)) throw new TypeError('Cannot canonicalize circular array structure');
    seen.add(value);
    const items = value.map((item) => (isJsonOmitted(item) ? 'null' : serializeCanonical(item, seen)));
    seen.delete(value);
    return `[${items.join(',')}]`;
  }

  if (!isRecord(value)) {
    const serialized: string | undefined = JSON.stringify(value);
    return serialized ?? 'null';
  }

  if (seen.has(value)) throw new TypeError('Cannot canonicalize circular object structure');
  seen.add(value);
  const keys = Object.keys(value)
    .filter((k) => !isJsonOmitted(value[k]))
    .sort();
  const entries = keys.map((k) => `${JSON.stringify(k)}:${serializeCanonical(value[k], seen)}`);
  seen.delete(value);
  return `{${entries.join(',')}}`;
};

/** Deterministically serializes objects with lexically sorted keys for repeatable signatures and snapshots. */
export const canonicalJsonStringify = (value: unknown): string => {
  return serializeCanonical(value, new WeakSet<object>());
};

/**
 * Performs constant-time comparison over two non-empty equal-length hex/signature strings.
 * Returns `false` for empty strings or length mismatches without short-circuiting content comparison.
 */
export const constantTimeHexEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

/** Signs `message` with `secretKey` using portable WebCrypto HMAC-SHA256 and returns a lowercase hex digest. */
export const computeHmacSha256Hex = async (message: string, secretKey: string): Promise<string> => {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('WebCrypto SubtleCrypto is unavailable for HMAC-SHA256 signing');
  }
  if (!secretKey) {
    throw new Error('HMAC signing secretKey must be non-empty');
  }

  const encoder = new TextEncoder();
  const key = await subtle.importKey(
    'raw',
    encoder.encode(secretKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
};

/** Canonicalizes `payload` via `canonicalJsonStringify` and signs it with HMAC-SHA256. */
export const signCanonicalJsonHex = async (payload: unknown, secretKey: string): Promise<string> => {
  return computeHmacSha256Hex(canonicalJsonStringify(payload), secretKey);
};

/** Verifies `expectedHex` against `computeHmacSha256Hex(message, secretKey)` in constant time. */
export const verifyHmacSha256Hex = async (
  message: string,
  secretKey: string,
  expectedHex: string,
): Promise<boolean> => {
  if (!expectedHex) return false;
  const actual = await computeHmacSha256Hex(message, secretKey);
  return constantTimeHexEqual(actual, expectedHex.toLowerCase());
};
