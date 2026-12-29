export { canonicalJsonStringify } from '@openwebclient/primitives/json';
export { constantTimeHexEqual } from '@openwebclient/primitives/hash';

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
