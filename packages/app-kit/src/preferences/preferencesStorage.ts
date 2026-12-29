import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { isRecord } from '@openwebclient/primitives/guards';
import { sanitizeAppPreferences } from './preferencesSchema.ts';
import type { AppPreferences, AppPreferencesStorageLike } from './types.ts';

/** Safe synchronous storage adapter with in-memory fallback when Web Storage is unavailable. */
export interface SafeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): boolean;
  isDegraded(): boolean;
}

/** Creates a fail-soft storage wrapper backed by injected storage or `localStorage`. */
export const createSafeStorage = (injected?: AppPreferencesStorageLike | null): SafeStorage => {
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

/** Migrates legacy theme, player, and server keys into a normalized `AppPreferences` snapshot. */
export const migrateLegacyPreferences = (storage: SafeStorage, base: AppPreferences): AppPreferences => {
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
