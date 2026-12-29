/** Configuration options for {@link createBoundedCache}. */
export interface BoundedCacheOptions<V> {
  readonly maxEntries: number;
  readonly maxBytes?: number;
  readonly estimateBytes?: (value: V, key: string) => number;
  readonly onEvict?: (key: string, value: V) => void;
}

/** Live diagnostic snapshot returned by {@link BoundedCache.stats}. */
export interface BoundedCacheStats {
  readonly size: number;
  readonly bytes: number;
  readonly maxEntries: number;
  readonly maxBytes: number | undefined;
  readonly hits: number;
  readonly misses: number;
  readonly evictions: number;
}

/** O(1) bounded LRU cache supporting entry-count and optional byte-size limits. */
export interface BoundedCache<V> {
  get(key: string): V | undefined;
  set(key: string, value: V): boolean;
  has(key: string): boolean;
  delete(key: string): boolean;
  clear(): void;
  evictTo(targetRatio: number): number;
  stats(): BoundedCacheStats;
}

const cap = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

/** Creates an O(1) Map-backed LRU cache bounded by entry count and optional byte budget. */
export const createBoundedCache = <V>(options: BoundedCacheOptions<V>): BoundedCache<V> => {
  const maxEntries = cap(options.maxEntries);
  const maxBytes = options.maxBytes !== undefined ? cap(options.maxBytes) : undefined;
  const entries = new Map<string, readonly [V, number]>();

  let bytes = 0;
  let hits = 0;
  let misses = 0;
  let evictions = 0;

  const remove = (key: string): boolean => {
    const cur = entries.get(key);
    if (!cur) return false;
    entries.delete(key);
    bytes = Math.max(0, bytes - cur[1]);
    return true;
  };

  const evictOldest = (): boolean => {
    const oldest = entries.entries().next().value;
    if (!oldest) return false;

    const [key, [val, itemBytes]] = oldest;
    entries.delete(key);
    bytes = Math.max(0, bytes - itemBytes);
    evictions += 1;
    options.onEvict?.(key, val);
    return true;
  };

  const get = (key: string): V | undefined => {
    const entry = entries.get(key);
    if (!entry) {
      misses += 1;
      return undefined;
    }

    entries.delete(key);
    entries.set(key, entry);
    hits += 1;
    return entry[0];
  };

  const set = (key: string, value: V): boolean => {
    const raw = options.estimateBytes ? options.estimateBytes(value, key) : 0;
    const itemBytes = Number.isFinite(raw) && raw > 0 ? raw : 0;
    if (maxEntries <= 0 || (maxBytes !== undefined && itemBytes > maxBytes)) {
      remove(key);
      return false;
    }

    remove(key);
    entries.set(key, [value, itemBytes]);
    bytes += itemBytes;

    while (entries.size > maxEntries || (maxBytes !== undefined && bytes > maxBytes)) {
      if (!evictOldest()) break;
    }
    return true;
  };

  const evictTo = (targetRatio: number): number => {
    const ratio = Number.isFinite(targetRatio) ? Math.min(1, Math.max(0, targetRatio)) : 0;
    const targetEntries = Math.floor(entries.size * ratio);
    const targetBytes = maxBytes !== undefined ? Math.floor(bytes * ratio) : Infinity;

    let removed = 0;
    while (entries.size > 0 && (entries.size > targetEntries || bytes > targetBytes)) {
      if (!evictOldest()) break;
      removed += 1;
    }
    return removed;
  };

  return Object.freeze({
    get,
    set,
    has: (key: string) => entries.has(key),
    delete: remove,
    clear: () => { entries.clear(); bytes = 0; },
    evictTo,
    stats: () => Object.freeze({ size: entries.size, bytes, maxEntries, maxBytes, hits, misses, evictions }),
  });
};
