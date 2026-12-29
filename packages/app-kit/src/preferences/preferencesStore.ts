import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { isRecord } from '@openwebclient/primitives/guards';
import {
  APP_PREFERENCES_STORAGE_KEY,
  parseStoredAppPreferences,
  sanitizeAppPreferences,
  serializeAppPreferences,
  type AppPreferences,
  type AppPreferencesPatch,
} from './preferencesSchema.ts';

/** Minimal synchronous Web Storage subset accepted by `createAppPreferencesStore`. */
export interface AppPreferencesStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

/** Listener invoked when `AppPreferences` changes. */
export type AppPreferencesListener = (next: AppPreferences, previous: AppPreferences | undefined) => void;
/** Unsubscribe callback returned by `AppPreferencesStore.subscribe()`. */
export type AppPreferencesUnsubscribe = () => void;

/** Injectable configuration for `createAppPreferencesStore()`. */
export interface AppPreferencesStoreOptions {
  readonly storage?: AppPreferencesStorageLike | null | undefined;
  readonly storageKey?: string | undefined;
  readonly syncLegacyThemeKeys?: boolean | undefined;
}

/** Schema-versioned reactive preferences store with safe storage fallback. */
export interface AppPreferencesStore {
  get(): AppPreferences;
  update(patch: AppPreferencesPatch): AppPreferences;
  reset(): AppPreferences;
  subscribe(listener: AppPreferencesListener, options?: { readonly immediate?: boolean }): AppPreferencesUnsubscribe;
  isStorageDegraded(): boolean;
}

interface SafeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): boolean;
  isDegraded(): boolean;
}

const createSafeStorage = (injected?: AppPreferencesStorageLike | null): SafeStorage => {
  const memory = new Map<string, string>();
  let degraded = false;
  let backend: AppPreferencesStorageLike | null = null;

  if (injected !== undefined) {
    backend = injected;
  } else {
    try {
      backend = typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
      degraded = true;
      backend = null;
    }
  }

  return {
    getItem(key: string): string | null {
      if (!backend) return memory.get(key) ?? null;
      try {
        return backend.getItem(key);
      } catch {
        degraded = true;
        return memory.get(key) ?? null;
      }
    },
    setItem(key: string, value: string): boolean {
      memory.set(key, value);
      if (!backend) return true;
      try {
        backend.setItem(key, value);
        return true;
      } catch {
        degraded = true;
        return false;
      }
    },
    isDegraded: () => degraded,
  };
};

const readLegacyJson = (storage: SafeStorage, key: string): Record<string, unknown> | null => {
  const raw = storage.getItem(key);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const migrateLegacyPreferences = (storage: SafeStorage, base: AppPreferences): AppPreferences => {
  const patch: Record<string, unknown> = { ...base };

  const displayTheme = storage.getItem(STORAGE_KEYS.DISPLAY_THEME);
  if (displayTheme === 'light' || displayTheme === 'dark') {
    patch['theme'] = displayTheme;
  }

  const brandTheme = storage.getItem(STORAGE_KEYS.BRAND_THEME);
  if (brandTheme && brandTheme.trim()) {
    patch['brandTheme'] = brandTheme.trim();
  }

  const playerEnvelope = readLegacyJson(storage, STORAGE_KEYS.PLAYER_PREFERENCES);
  const playerPrefs = playerEnvelope && isRecord(playerEnvelope['preferences'])
    ? playerEnvelope['preferences']
    : playerEnvelope;
  if (playerPrefs) {
    if (typeof playerPrefs['subtitleLanguage'] === 'string') patch['subtitleLang'] = playerPrefs['subtitleLanguage'];
    if (typeof playerPrefs['preferredAudioTrack'] === 'string') patch['audioLang'] = playerPrefs['preferredAudioTrack'];
    if (typeof playerPrefs['playbackSpeed'] === 'number') patch['playbackRate'] = playerPrefs['playbackSpeed'];
    if (typeof playerPrefs['autoplayNext'] === 'boolean') patch['autoplayNext'] = playerPrefs['autoplayNext'];
  }

  const legacyAutoplay = storage.getItem(STORAGE_KEYS.PLAYER_AUTOPLAY_NEXT_LEGACY);
  if (!playerPrefs && (legacyAutoplay === 'true' || legacyAutoplay === 'false')) {
    patch['autoplayNext'] = legacyAutoplay === 'true';
  }

  const serversEnvelope = readLegacyJson(storage, STORAGE_KEYS.SERVERS)
    ?? readLegacyJson(storage, STORAGE_KEYS.WORKBENCH_SERVERS);
  if (serversEnvelope) {
    const activeId = serversEnvelope['activeServerId'] ?? serversEnvelope['activeId'];
    if (typeof activeId === 'string' && activeId.trim()) patch['activeServerId'] = activeId.trim();
  }

  return sanitizeAppPreferences(patch);
};

/** Creates a schema-versioned persistent preferences store with legacy migration and quota/security fallback. */
export const createAppPreferencesStore = (options: AppPreferencesStoreOptions = {}): AppPreferencesStore => {
  const storageKey = options.storageKey ?? APP_PREFERENCES_STORAGE_KEY;
  const syncLegacyThemeKeys = options.syncLegacyThemeKeys ?? true;
  const storage = createSafeStorage(options.storage);
  const listeners = new Set<AppPreferencesListener>();

  const parsed = parseStoredAppPreferences(storage.getItem(storageKey));
  let current = parsed.needsRewrite
    ? migrateLegacyPreferences(storage, parsed.preferences)
    : parsed.preferences;

  if (parsed.needsRewrite) {
    storage.setItem(storageKey, serializeAppPreferences(current));
  }

  const persist = (next: AppPreferences): void => {
    storage.setItem(storageKey, serializeAppPreferences(next));
    if (syncLegacyThemeKeys) {
      storage.setItem(STORAGE_KEYS.DISPLAY_THEME, next.theme);
      storage.setItem(STORAGE_KEYS.BRAND_THEME, next.brandTheme);
    }
  };

  const commit = (next: AppPreferences): AppPreferences => {
    if (serializeAppPreferences(current) === serializeAppPreferences(next)) return current;
    const prev = current;
    current = next;
    persist(next);
    for (const listener of [...listeners]) listener(next, prev);
    return next;
  };

  return {
    get: () => current,
    update: (patch) => {
      const merged: Record<string, unknown> = {
        ...current,
        ...patch,
        subtitleStyle: patch.subtitleStyle
          ? { ...current.subtitleStyle, ...patch.subtitleStyle }
          : current.subtitleStyle,
      };
      return commit(sanitizeAppPreferences(merged));
    },
    reset: () => commit(sanitizeAppPreferences({})),
    subscribe: (listener, { immediate = false } = {}) => {
      listeners.add(listener);
      if (immediate) listener(current, undefined);
      return () => {
        listeners.delete(listener);
      };
    },
    isStorageDegraded: () => storage.isDegraded(),
  };
};
