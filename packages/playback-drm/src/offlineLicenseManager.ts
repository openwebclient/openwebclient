import type { PersistedStorage } from '@openwebclient/data-types/runtime';
import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';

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
  getLicense(itemId: string, nowMs?: number): OfflineLicenseRecord | null;
  listActiveLicenses(nowMs?: number): ReadonlyArray<OfflineLicenseRecord>;
  revokeLicense(itemId: string): boolean;
  pruneExpired(nowMs?: number): number;
}

const STORAGE_KEY = STORAGE_KEYS.DRM_OFFLINE_LICENSES;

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
      if (!record.itemId.trim() || !record.sessionId.trim() || !record.keySystem.trim()) {
        throw new Error('Offline license record requires non-empty itemId, sessionId, and keySystem.');
      }
      if (!Number.isFinite(record.expiresAtMs)) {
        throw new Error('Offline license record requires a finite expiresAtMs timestamp.');
      }
      records.set(record.itemId, Object.freeze({ ...record }));
      persist();
    },
    getLicense(itemId: string, nowMs = Date.now()) {
      const rec = records.get(itemId) ?? null;
      if (rec && rec.expiresAtMs <= nowMs) {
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
    pruneExpired(nowMs = Date.now()) {
      let removed = 0;
      for (const [id, rec] of records.entries()) {
        if (rec.expiresAtMs <= nowMs) {
          records.delete(id);
          removed += 1;
        }
      }
      if (removed > 0) persist();
      return removed;
    },
  });
};
