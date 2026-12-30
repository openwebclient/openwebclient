import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { isRecord } from '@openwebclient/primitives/guards';

/** Automatic skip behavior persisted for `<sbc-video-player>` intro/outro segments. */
export type PlayerSkipMode = 'manual' | 'auto';

/** Maximum adaptive video quality ceiling persisted for `<sbc-video-player>`. */
export type PlayerQualityCeiling = 'auto' | '480p' | '720p' | '1080p' | '2160p';

/** Complete persisted player preference snapshot owned by the shared preferences store. */
export interface PlayerPreferences {
  /** Preferred subtitle/caption language (`'off'` disables captions). */
  readonly subtitleLanguage: string;
  /** Preferred audio track language selected when a stream exposes it. */
  readonly preferredAudioTrack: string;
  /** Playback rate applied by the player HUD (`0.25`–`4`). */
  readonly playbackSpeed: number;
  /** Whether the next episode auto-advances after the current item ends. */
  readonly autoplayNext: boolean;
  /** Upper bound for adaptive quality selection (`'auto'` leaves ABR unconstrained). */
  readonly qualityCeiling: PlayerQualityCeiling;
  /** Whether intro skip hints advance automatically (`'auto'`) or wait for user click (`'manual'`). */
  readonly skipMode: PlayerSkipMode;
}

/** Partial preference patch accepted by `PlayerPreferencesStore.update()`. */
export type PlayerPreferencesPatch = Partial<PlayerPreferences>;
/** Change listener invoked after a persisted preference snapshot changes. */
export type PlayerPreferencesListener = (preferences: PlayerPreferences, previous: PlayerPreferences | undefined) => void;
/** Unsubscribe callback returned by `PlayerPreferencesStore.subscribe()`. */
export type PlayerPreferencesUnsubscribe = () => void;
/** Minimal synchronous Web Storage subset accepted by the preferences store. */
export interface PlayerPreferencesStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

const VERSION = 1;
/** Schema version persisted inside the player preferences JSON envelope. */
export const PLAYER_PREFERENCES_SCHEMA_VERSION = VERSION;
/** `localStorage` key holding the versioned player preferences envelope. */
export const PLAYER_PREFERENCES_STORAGE_KEY = STORAGE_KEYS.PLAYER_PREFERENCES;
/** Legacy `localStorage` key migrated once into the versioned preferences store. */
export const AUTOPLAY_NEXT_STORAGE_KEY = STORAGE_KEYS.PLAYER_AUTOPLAY_NEXT_LEGACY;
/** Explicit first-run defaults; also applied per-field when persisted data is invalid. */
export const DEFAULT_PLAYER_PREFERENCES: PlayerPreferences = Object.freeze({
  subtitleLanguage: 'off', preferredAudioTrack: 'default', playbackSpeed: 1,
  autoplayNext: false, qualityCeiling: 'auto', skipMode: 'manual',
});
/** Parsed envelope plus migration signal consumed by the store bootstrap. */
export interface ParsedPlayerPreferences {
  readonly preferences: PlayerPreferences;
  readonly needsRewrite: boolean;
}

const def = DEFAULT_PLAYER_PREFERENCES;

const label = (v: unknown, f: string): string => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s && s.length <= 64 ? s : f;
};

const speed = (v: unknown): number => {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0.25 && v <= 4 ? v : def.playbackSpeed;
};

const quality = (v: unknown): PlayerQualityCeiling => {
  return v === 'auto' || v === '480p' || v === '720p' || v === '1080p' || v === '2160p' ? v : def.qualityCeiling;
};

const skipMode = (v: unknown): PlayerSkipMode => {
  return v === 'auto' || v === 'manual' ? v : def.skipMode;
};

/** Normalizes any candidate record into a complete, immutable preference snapshot (invalid fields use defaults). */
export const sanitizePlayerPreferences = (x: unknown): PlayerPreferences => {
  if (!isRecord(x)) return def;
  return Object.freeze({
    subtitleLanguage: label(x['subtitleLanguage'], def.subtitleLanguage),
    preferredAudioTrack: label(x['preferredAudioTrack'], def.preferredAudioTrack),
    playbackSpeed: speed(x['playbackSpeed']),
    autoplayNext: typeof x['autoplayNext'] === 'boolean' ? x['autoplayNext'] : def.autoplayNext,
    qualityCeiling: quality(x['qualityCeiling']),
    skipMode: skipMode(x['skipMode']),
  });
};

const parsed = (needsRewrite: boolean): ParsedPlayerPreferences => {
  return { preferences: def, needsRewrite };
};

/** Parses raw JSON without throwing; precedence: versioned envelope fields > explicit defaults. */
export const parseStoredPlayerPreferences = (r: string | null): ParsedPlayerPreferences => {
  if (r === null) return parsed(true);
  let d: unknown;
  try { d = JSON.parse(r); } catch { return parsed(true); }
  if (!isRecord(d)) return parsed(true);

  const version = Number(d['schemaVersion']) || 0;
  if (version > VERSION) return parsed(false);
  const c: unknown = 'preferences' in d ? d['preferences'] : d;
  if (!isRecord(c)) return parsed(true);
  return {
    preferences: sanitizePlayerPreferences(c),
    needsRewrite: version !== VERSION,
  };
};

/** Serializes a preference snapshot into the current versioned storage envelope. */
export const serializePlayerPreferences = (p: PlayerPreferences): string => {
  return JSON.stringify({ schemaVersion: VERSION, preferences: p });
};
