import {
  AUTOPLAY_NEXT_STORAGE_KEY as LEGACY_KEY,
  PLAYER_PREFERENCES_STORAGE_KEY as STORAGE_KEY,
  parseStoredPlayerPreferences as parsePrefs,
  sanitizePlayerPreferences as sanitizePrefs,
  serializePlayerPreferences as serializePrefs,
  type PlayerPreferences,
  type PlayerPreferencesListener,
  type PlayerPreferencesPatch,
  type PlayerPreferencesStorageLike,
  type PlayerPreferencesUnsubscribe,
} from './playerPreferencesSchema.ts';

/** Injectable storage configuration for `createPlayerPreferencesStore()`. */
export interface PlayerPreferencesStoreOptions {
  /** Explicit storage backend, or `null` to force in-memory-only behavior; omit for SSR-safe `localStorage`. */
  readonly storage?: PlayerPreferencesStorageLike | null;
}

/** Shared player preferences store exposing one immutable snapshot and one change subscription contract. */
export interface PlayerPreferencesStore {
  /** Returns the current immutable preference snapshot. */
  get(): PlayerPreferences;
  /** Sanitizes and persists a partial update; notifies listeners only when a field changes. */
  update(patch: PlayerPreferencesPatch): PlayerPreferences;
  /** Subscribes to snapshots changes; returns an idempotent unsubscribe callback. */
  subscribe(listener: PlayerPreferencesListener, options?: { readonly immediate?: boolean }): PlayerPreferencesUnsubscribe;
}

interface SafeStorage { getItem(key: string): string | null; setItem(key: string, value: string): boolean; removeItem(key: string): void; }

const resolve = (o: PlayerPreferencesStoreOptions): SafeStorage => {
  const map = new Map<string, string>();
  const m: SafeStorage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => (map.set(k, v), true),
    removeItem: (k) => map.delete(k),
  };

  let b: PlayerPreferencesStorageLike | null = null;
  if ('storage' in o) b = o.storage ?? null;
  else {
    try { b = typeof localStorage === 'undefined' ? null : localStorage; } catch {
      /* rfc-allow RFC-001-NO-EMPTY-CATCH: Locked-down/private WebViews throw on localStorage access */
      b = null;
    }
  }

  if (!b) return m;
  return {
    getItem(k) {
      try { return b.getItem(k); } catch {
        /* rfc-allow RFC-001-NO-EMPTY-CATCH: Restricted storage reads degrade to in-memory state */
        return m.getItem(k);
      }
    },
    setItem(k, v) {
      try { b.setItem(k, v); return true; } catch {
        /* rfc-allow RFC-001-NO-EMPTY-CATCH: Quota/security write failures degrade to in-memory state */
        m.setItem(k, v);
        return false;
      }
    },
    removeItem(k) {
      try { b.removeItem?.(k); } catch {
        /* rfc-allow RFC-001-NO-EMPTY-CATCH: Restricted storage removes degrade to in-memory state */
        m.removeItem(k);
      }
    },
  };
};

/**
 * Load precedence: valid versioned envelope fields (migrated/sanitized) > legacy autoplay-next key
 * when no valid current envelope exists (or the envelope needs migration/corruption repair) > explicit defaults.
 */
const load = (s: SafeStorage): PlayerPreferences => {
  const parsed = parsePrefs(s.getItem(STORAGE_KEY));
  let prefs = parsed.preferences;
  let rewrite = parsed.needsRewrite;
  let usedLegacy = false;

  const legacy = s.getItem(LEGACY_KEY);
  if (legacy === 'true' || legacy === 'false') {
    usedLegacy = true;
    if (rewrite) prefs = sanitizePrefs({ ...prefs, autoplayNext: legacy === 'true' });
  }

  if (rewrite) {
    if (s.setItem(STORAGE_KEY, serializePrefs(prefs)) && usedLegacy) s.removeItem(LEGACY_KEY);
  } else if (usedLegacy) {
    s.removeItem(LEGACY_KEY);
  }
  return prefs;
};

/** Creates an isolated preferences store backed by injected, SSR-safe, or memory storage. */
export const createPlayerPreferencesStore = (o: PlayerPreferencesStoreOptions = {}): PlayerPreferencesStore => {
  const s = resolve(o);
  let current = load(s);
  const subs = new Set<PlayerPreferencesListener>();

  const update = (p: PlayerPreferencesPatch): PlayerPreferences => {
    const next = sanitizePrefs({ ...current, ...p });
    if (serializePrefs(current) === serializePrefs(next)) return current;

    const prev = current;
    current = next;
    s.setItem(STORAGE_KEY, serializePrefs(next));
    for (const fn of [...subs]) fn(next, prev);
    return next;
  };

  const subscribe = (
    fn: PlayerPreferencesListener,
    { immediate = false }: { readonly immediate?: boolean } = {},
  ): PlayerPreferencesUnsubscribe => {
    subs.add(fn);
    if (immediate) fn(current, undefined);
    return () => { subs.delete(fn); };
  };

  return { get: () => current, update, subscribe };
};

let defaultStore: PlayerPreferencesStore | null = null;
const store = (): PlayerPreferencesStore => { return defaultStore ??= createPlayerPreferencesStore(); };
/** Returns the shared snapshot; precedence: valid persisted envelope > legacy autoplay key > defaults. */
export const getPlayerPreferences = (): PlayerPreferences => { return store().get(); };
/** Applies and persists a partial update on the shared store, notifying subscribers on changes. */
export const updatePlayerPreferences = (patch: PlayerPreferencesPatch): PlayerPreferences => { return store().update(patch); };
/** Subscribes to shared player preference changes; returns the unsubscribe callback. */
export const subscribePlayerPreferences = (
  listener: PlayerPreferencesListener,
  options?: { readonly immediate?: boolean },
): PlayerPreferencesUnsubscribe => {
  return store().subscribe(listener, options);
};

export {
  AUTOPLAY_NEXT_STORAGE_KEY, DEFAULT_PLAYER_PREFERENCES, PLAYER_PREFERENCES_SCHEMA_VERSION, PLAYER_PREFERENCES_STORAGE_KEY,
  parseStoredPlayerPreferences, sanitizePlayerPreferences, serializePlayerPreferences, type ParsedPlayerPreferences, type PlayerPreferences,
  type PlayerPreferencesListener, type PlayerPreferencesPatch, type PlayerPreferencesStorageLike, type PlayerPreferencesUnsubscribe,
  type PlayerQualityCeiling, type PlayerSkipMode
} from './playerPreferencesSchema.ts';
