/** Reads a non-empty string property from an untyped response object, or returns `fallback`. */
export const readStr = (obj: unknown, key: string, fallback = ''): string => {
  if (!obj || typeof obj !== 'object') return fallback;
  const val = Reflect.get(obj, key);
  return typeof val === 'string' && val.length > 0 ? val : fallback;
};

/** Reads a finite number property from an untyped response object, or returns `fallback`. */
export const readNum = (obj: unknown, key: string, fallback: number): number => {
  if (!obj || typeof obj !== 'object') return fallback;
  const val = Reflect.get(obj, key);
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
};
