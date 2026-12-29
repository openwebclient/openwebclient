import { isRecord } from './guards.ts';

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
