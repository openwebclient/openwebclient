import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { RUNTIME_CONFIG_EVENTS } from '@openwebclient/client-env-config';
import type { EventBus } from '@openwebclient/data-types/runtime';
import { isRecord, safeJsonParse } from '@openwebclient/primitives/guards';
import type { ManagedServerProfile, RedactedServerSummary, ServerConnectionStorageLike } from './types.ts';

/** Canonical default storage key for persisted multi-server profiles. */
export const DEFAULT_SERVERS_STORAGE_KEY = STORAGE_KEYS.SERVERS;

/** Multi-server profile store shared by Workbench and composer apps with zero token leakage in summaries. */
export interface ServerConnectionStore {
  list(): readonly ManagedServerProfile[];
  getActive(): ManagedServerProfile | null;
  getRedactedSummary(): RedactedServerSummary;
  save(profile: ManagedServerProfile, activate?: boolean): ManagedServerProfile;
  switchActive(id: string): ManagedServerProfile | null;
  remove(id: string): boolean;
  disconnect(): void;
}

const loadPersistedState = (
  storage: ServerConnectionStorageLike | null,
  storageKey: string,
): { profiles: ManagedServerProfile[]; activeId: string | null } => {
  if (!storage) return { profiles: [], activeId: null };

  try {
    const parsed = safeJsonParse(storage.getItem(storageKey) ?? '');
    if (!isRecord(parsed) || !Array.isArray(parsed['profiles'])) {
      return { profiles: [], activeId: null };
    }

    const profiles = parsed['profiles'].filter(
      (p): p is ManagedServerProfile => isRecord(p) && typeof p['id'] === 'string' && typeof p['targetUrl'] === 'string',
    );
    const activeId = typeof parsed['activeId'] === 'string' ? parsed['activeId'] : null;
    return { profiles, activeId };
  } catch {
    return { profiles: [], activeId: null };
  }
};

/** Creates a persisted multi-server store with optional seed profiles and safe localStorage fallback. */
export const createServerConnectionStore = (options: {
  readonly storage?: ServerConnectionStorageLike | null;
  readonly storageKey?: string;
  readonly initialProfiles?: readonly ManagedServerProfile[];
  readonly eventBus?: EventBus | null;
} = {}): ServerConnectionStore => {
  const storage = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  const storageKey = options.storageKey ?? DEFAULT_SERVERS_STORAGE_KEY;
  const eventBus = options.eventBus ?? null;
  const loaded = loadPersistedState(storage, storageKey);
  let profiles = loaded.profiles.length > 0 ? loaded.profiles : [...(options.initialProfiles ?? [])];
  let activeId = loaded.activeId ?? profiles[0]?.id ?? null;

  const persist = (): void => {
    if (!storage) return;
    try {
      storage.setItem(storageKey, JSON.stringify({ activeId, profiles }));
    } catch {
      return;
    }
  };

  const getActive = (): ManagedServerProfile | null => profiles.find((p) => p.id === activeId) ?? null;

  return Object.freeze({
    list: () => [...profiles],
    getActive,
    getRedactedSummary(): RedactedServerSummary {
      const active = getActive();
      if (!active) {
        return Object.freeze({
          connected: false, activeId: null, serverUrl: null, serverName: null,
          mode: null, flavor: null, userId: null, username: null,
        });
      }

      return Object.freeze({
        connected: Boolean(active.accessToken), activeId: active.id, serverUrl: active.targetUrl,
        serverName: active.name, mode: active.mode, flavor: active.flavor,
        userId: active.userId ?? null, username: active.username ?? null,
      });
    },
    save(profile: ManagedServerProfile, activate = true) {
      const previous = getActive();
      const idx = profiles.findIndex((p) => p.id === profile.id);
      if (idx >= 0) profiles[idx] = profile;
      else profiles.push(profile);

      if (activate) activeId = profile.id;
      persist();
      if (activate) eventBus?.emit(RUNTIME_CONFIG_EVENTS.SERVER_PROFILE_CHANGED, { previous, current: profile });
      return profile;
    },
    switchActive(id: string) {
      const found = profiles.find((p) => p.id === id) ?? null;
      if (!found) return null;

      const previous = getActive();
      activeId = found.id;
      persist();
      eventBus?.emit(RUNTIME_CONFIG_EVENTS.SERVER_PROFILE_CHANGED, { previous, current: found });
      return found;
    },
    remove(id: string) {
      const next = profiles.filter((p) => p.id !== id);
      if (next.length === profiles.length) return false;

      profiles = next;
      if (activeId === id) activeId = profiles[0]?.id ?? null;
      persist();
      return true;
    },
    disconnect() {
      if (!activeId) return;

      profiles = profiles.map((p) => (p.id === activeId ? { ...p, userId: null, username: null, accessToken: null } : p));
      persist();
    },
  });
};
