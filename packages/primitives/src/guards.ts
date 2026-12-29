/** Returns `true` when `value` is a non-null, non-array plain record object. */
export const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

/** Filters an unknown input onto an array of plain record objects (empty array when invalid). */
export const toRecordArray = (value: unknown): Array<Record<string, unknown>> => {
  if (!Array.isArray(value)) return [];
  const out: Array<Record<string, unknown>> = [];
  for (const entry of value) {
    if (isRecord(entry)) out.push(entry);
  }
  return out;
};

/** Extracts a string-valued dictionary from an unknown record (`undefined` for non-records). */
export const toStringRecord = (value: unknown): Record<string, string> | undefined => {
  if (!isRecord(value)) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'string') out[k] = v;
  }
  return out;
};

/** Safely parses a JSON string into an unknown value, returning `null` on invalid JSON. */
export const safeJsonParse = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/** Copies selected string-valued keys from a record without emitting undefined or blank entries when `nonEmpty`. */
export const pickStrings = <K extends string>(
  src: Record<string, unknown>,
  keys: readonly K[],
  nonEmpty = false,
): Partial<Record<K, string>> => {
  const out: Partial<Record<K, string>> = {};
  for (const k of keys) {
    const v = src[k];
    if (typeof v === 'string' && (!nonEmpty || v.trim().length > 0)) out[k] = v;
  }
  return out;
};
