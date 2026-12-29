/**
 * Composable test fixture factory helper (RFC-001 §10.2).
 * Merges deterministic domain defaults with selective per-test overrides.
 */
export const mockFactory = <T extends object>(
  defaults: T,
): (overrides?: Partial<T>) => T => {
  if (!defaults || typeof defaults !== 'object') {
    throw new TypeError('mockFactory: defaults must be an object');
  }
  return (overrides: Partial<T> = {}): T => {
    return {
      ...defaults,
      ...overrides,
    };
  };
};
