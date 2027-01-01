import type { SubtitleStyleOptions } from '@openwebclient/data-types/player';
import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { isRecord } from '@openwebclient/primitives/guards';
import {
  CAPTION_TRACK_MODE,
  PLAYER_QUALITY_CEILING,
  PLAYER_SKIP_MODE,
  isPlayerQualityCeiling,
  isPlayerSkipMode,
  type PlayerQualityCeiling,
  type PlayerSkipMode,
} from '../playerEnums.ts';
import { PLAYER_THRESHOLDS } from '../playerProtocol.ts';

export {
  PLAYER_QUALITY_CEILING,
  PLAYER_QUALITY_CEILINGS,
  PLAYER_SKIP_MODE,
  PLAYER_SKIP_MODES,
  isPlayerQualityCeiling,
  isPlayerSkipMode,
  type PlayerQualityCeiling,
  type PlayerSkipMode,
} from '../playerEnums.ts';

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
  /** Optional persisted caption appearance preferences. */
  readonly subtitleStyle?: SubtitleStyleOptions;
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
  subtitleLanguage: CAPTION_TRACK_MODE.OFF, preferredAudioTrack: 'default', playbackSpeed: 1,
  autoplayNext: false, qualityCeiling: PLAYER_QUALITY_CEILING.AUTO, skipMode: PLAYER_SKIP_MODE.MANUAL,
});
/** Parsed envelope plus migration signal consumed by the store bootstrap. */
export interface ParsedPlayerPreferences {
  readonly preferences: PlayerPreferences;
  readonly needsRewrite: boolean;
}

const def = DEFAULT_PLAYER_PREFERENCES;

const label = (v: unknown, f: string): string => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s && s.length <= PLAYER_THRESHOLDS.LABEL_MAX_LEN ? s : f;
};

const speed = (v: unknown): number => {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0.25 && v <= 4 ? v : def.playbackSpeed;
};

const quality = (v: unknown): PlayerQualityCeiling => {
  return isPlayerQualityCeiling(v) ? v : def.qualityCeiling;
};

const skipMode = (v: unknown): PlayerSkipMode => {
  return isPlayerSkipMode(v) ? v : def.skipMode;
};

const sanitizeSubtitleStyle = (v: unknown): SubtitleStyleOptions | undefined => {
  if (!isRecord(v)) return undefined;

  const out: { fontSize?: string; backgroundOpacity?: number; edgeStyle?: string; color?: string } = {};
  if (v['fontSize'] === 'small' || v['fontSize'] === 'medium' || v['fontSize'] === 'large') out.fontSize = v['fontSize'];

  if (typeof v['backgroundOpacity'] === 'number' && Number.isFinite(v['backgroundOpacity'])) {
    out.backgroundOpacity = Math.max(0, Math.min(1, v['backgroundOpacity']));
  }

  if (v['edgeStyle'] === 'none' || v['edgeStyle'] === 'drop-shadow' || v['edgeStyle'] === 'outline') out.edgeStyle = v['edgeStyle'];
  if (typeof v['color'] === 'string' && v['color'].trim() && v['color'].trim().length <= 32) out.color = v['color'].trim();

  return Object.keys(out).length > 0 ? Object.freeze(out) : undefined;
};

/** Normalizes any candidate record into a complete, immutable preference snapshot (invalid fields use defaults). */
export const sanitizePlayerPreferences = (x: unknown): PlayerPreferences => {
  if (!isRecord(x)) return def;
  const subtitleStyle = sanitizeSubtitleStyle(x['subtitleStyle']);
  return Object.freeze({
    subtitleLanguage: label(x['subtitleLanguage'], def.subtitleLanguage),
    preferredAudioTrack: label(x['preferredAudioTrack'], def.preferredAudioTrack),
    playbackSpeed: speed(x['playbackSpeed']),
    autoplayNext: typeof x['autoplayNext'] === 'boolean' ? x['autoplayNext'] : def.autoplayNext,
    qualityCeiling: quality(x['qualityCeiling']),
    skipMode: skipMode(x['skipMode']),
    ...(subtitleStyle ? { subtitleStyle } : {}),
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
