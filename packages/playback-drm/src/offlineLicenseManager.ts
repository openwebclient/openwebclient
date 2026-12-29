import type { PersistedStorage } from '@openwebclient/core/web/persistedStorage';

/** Persisted EME `persistent-license` session entry tracked with an epoch ms expiry. */
export interface OfflineLicenseRecord {
  readonly itemId: string;
  readonly sessionId: string;
  readonly keySystem: string;
  readonly expiresAtMs: number;
}

/** Store managing offline DRM license persistence, expiry pruning, and revocation. */
export interface OfflineLicenseManager {
  saveLicense(record: OfflineLicenseRecord): void;
  getLicense(itemId: string): OfflineLicenseRecord | null;
  listActiveLicenses(nowMs?: number): ReadonlyArray<OfflineLicenseRecord>;
  revokeLicense(itemId: string): boolean;
}

const STORAGE_KEY = 'drm:offline-licenses';

/** Persists EME `persistent-license` session IDs with expiration pruning. */
export const createOfflineLicenseManager = (options: {
  storage?: PersistedStorage | null;
} = {}): OfflineLicenseManager => {
  const { storage = null } = options;
  const records = new Map<string, OfflineLicenseRecord>();
  const initial = storage?.get<OfflineLicenseRecord[]>(STORAGE_KEY, []) ?? [];
  for (const r of initial) {
    if (r?.itemId && r?.sessionId) records.set(r.itemId, r);
  }

  const persist = (): void => {
    storage?.set(STORAGE_KEY, [...records.values()]);
  };

  return Object.freeze({
    saveLicense(record: OfflineLicenseRecord) {
      records.set(record.itemId, Object.freeze({ ...record }));
      persist();
    },
    getLicense(itemId: string) {
      const rec = records.get(itemId) ?? null;
      if (rec && rec.expiresAtMs <= Date.now()) {
        records.delete(itemId);
        persist();
        return null;
      }
      return rec;
    },
    listActiveLicenses(nowMs = Date.now()) {
      return Object.freeze([...records.values()].filter((r) => r.expiresAtMs > nowMs));
    },
    revokeLicense(itemId: string) {
      const existed = records.delete(itemId);
      if (existed) persist();
      return existed;
    },
  });
};
