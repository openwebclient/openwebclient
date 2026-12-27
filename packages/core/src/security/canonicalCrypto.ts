import { isRecord } from '../guards.ts';

/** Deterministically serializes objects with lexically sorted keys for repeatable signatures and snapshots. */
export function canonicalJsonStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((item) => canonicalJsonStringify(item)).join(',')}]`;
  if (!isRecord(value)) return JSON.stringify(value);

  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJsonStringify(value[k])}`).join(',')}}`;
}

/** Performs constant-time comparison over two equal-length hex/signature strings. */
export function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Signs `message` with `secretKey` using portable WebCrypto HMAC-SHA256 and returns a lowercase hex digest. */
export async function computeHmacSha256Hex(message: string, secretKey: string): Promise<string> {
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
}
