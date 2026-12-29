/** Computes a deterministic unsigned 32-bit FNV-1a hash suitable for sticky bucketing and cache keys. */
export const fnv1aHash = (input: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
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
