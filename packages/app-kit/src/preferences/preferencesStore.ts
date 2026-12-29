import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import {
  parseStoredAppPreferences,
  sanitizeAppPreferences,
  serializeAppPreferences,
} from './preferencesSchema.ts';
import { createSafeStorage, migrateLegacyPreferences } from './preferencesStorage.ts';
import { APP_PREFERENCES_STORAGE_KEY } from './preferencesDefaults.ts';
import type {
  AppPreferences,
  AppPreferencesPatch,
  AppPreferencesStorageLike,
} from './types.ts';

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
