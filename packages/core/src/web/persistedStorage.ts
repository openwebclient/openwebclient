import type { PersistedStorage, StorageBackendLike } from '@openwebclient/data-types/runtime';

export type { PersistedStorage, StorageBackendLike };

interface StoredEnvelope<T> {
  v: number;
  expiresAt: number | null;
  data: T;
}

const isStoredEnvelope = <T>(value: unknown, fallback: T): value is StoredEnvelope<T> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v: unknown = Reflect.get(value, 'v');
  const expiresAt: unknown = Reflect.get(value, 'expiresAt');
  if (typeof v !== 'number' || (expiresAt !== null && typeof expiresAt !== 'number') || !('data' in value)) {
    return false;
  }

  const data: unknown = Reflect.get(value, 'data');
  if (fallback === null || fallback === undefined) return true;
  if (Array.isArray(fallback)) return Array.isArray(data);
  if (typeof fallback === 'object') return Boolean(data && typeof data === 'object' && !Array.isArray(data));
  return typeof data === typeof fallback;
};

/**
 * Quota-safe, schema-versioned `localStorage` / `sessionStorage` persistence wrapper
 * with TTL expiration and graceful in-memory fallback for restricted TV/private WebViews.
 */
export const createPersistedStorage = (options: {
  namespace?: string;
  schemaVersion?: number;
  backend?: StorageBackendLike | null;
  now?: () => number;
} = {}): PersistedStorage => {
  const {
    namespace = 'openclient',
    schemaVersion = 1,
    now = () => Date.now(),
  } = options;

  const fallbackMap = new Map<string, string>();
  const memoryBackend: StorageBackendLike = {
    getItem: (k) => fallbackMap.get(k) ?? null,
    setItem: (k, v) => { fallbackMap.set(k, v); },
    removeItem: (k) => { fallbackMap.delete(k); },
  };

  const resolveSafeStorageBackend = (): StorageBackendLike => {
    if (options.backend) return options.backend;

    try {
      if (typeof localStorage === 'undefined') return memoryBackend;
      const probeKey = `${namespace}:__probe__`;
      localStorage.setItem(probeKey, '1');
      localStorage.removeItem(probeKey);
      return localStorage;
    } catch {
      return memoryBackend;
    }
  };

  const backend: StorageBackendLike = resolveSafeStorageBackend();

  const qualify = (key: string): string => `${namespace}:${key}`;

  const get = <T>(key: string, fallback: T): T => {
    try {
      const raw = backend.getItem(qualify(key));
      if (!raw) return fallback;

      const parsed: unknown = JSON.parse(raw);
      if (!isStoredEnvelope<T>(parsed, fallback) || parsed.v !== schemaVersion) {
        backend.removeItem(qualify(key));
        return fallback;
      }

      if (parsed.expiresAt !== null && now() > parsed.expiresAt) {
        backend.removeItem(qualify(key));
        return fallback;
      }

      return parsed.data;
    } catch {
      return fallback;
    }
  };

  const set = <T>(key: string, value: T, opts: { ttlMs?: number } = {}): boolean => {
    try {
      const envelope: StoredEnvelope<T> = {
        v: schemaVersion,
        expiresAt: typeof opts.ttlMs === 'number' && opts.ttlMs > 0 ? now() + opts.ttlMs : null,
        data: value,
      };
      backend.setItem(qualify(key), JSON.stringify(envelope));
      return true;
    } catch {
      return false;
    }
  };

  const remove = (key: string): void => {
    try {
      backend.removeItem(qualify(key));
    } catch {
      /* rfc-allow RFC-001-NO-EMPTY-CATCH: Ignore storage access errors in locked-down browsers */
      return;
    }
  };

  const hydrateSlice = <T extends Record<string, unknown>>(key: string, defaults: T): T => {
    const stored = get<Partial<T> | null>(key, null);
    if (!stored || typeof stored !== 'object') return { ...defaults };
    return { ...defaults, ...stored };
  };

  return Object.freeze({ get, set, remove, hydrateSlice });
};
