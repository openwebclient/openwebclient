import type { SubtitleStyleOptions } from '@openwebclient/data-types';
import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import { isRecord } from '@openwebclient/primitives/guards';

/** Supported display theme polarities persisted in `AppPreferences`. */
export type AppThemeMode = 'dark' | 'light';

/** Normalized subtitle appearance preferences persisted in `AppPreferences`. */
export interface AppSubtitleStylePreferences extends SubtitleStyleOptions {
  readonly fontSize: string;
  readonly color: string;
  readonly backgroundOpacity: number;
  readonly edgeStyle: string;
}

/** Complete schema-versioned persistent user preferences snapshot. */
export interface AppPreferences {
  readonly theme: AppThemeMode;
  readonly brandTheme: string;
  readonly subtitleStyle: AppSubtitleStylePreferences;
  readonly audioLang: string;
  readonly subtitleLang: string;
  readonly playbackRate: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly autoplayNext: boolean;
  readonly maxBandwidthBps: number | null;
  readonly activeServerId: string | null;
  readonly activeProfileId: string | null;
}

/** Partial update accepted by `AppPreferencesStore.update()`. */
export interface AppPreferencesPatch {
  readonly theme?: AppThemeMode | undefined;
  readonly brandTheme?: string | undefined;
  readonly subtitleStyle?: Partial<AppSubtitleStylePreferences> | undefined;
  readonly audioLang?: string | undefined;
  readonly subtitleLang?: string | undefined;
  readonly playbackRate?: number | undefined;
  readonly volume?: number | undefined;
  readonly muted?: boolean | undefined;
  readonly autoplayNext?: boolean | undefined;
  readonly maxBandwidthBps?: number | null | undefined;
  readonly activeServerId?: string | null | undefined;
  readonly activeProfileId?: string | null | undefined;
}

/** Parsed storage envelope with migration signal. */
export interface ParsedAppPreferences {
  readonly preferences: AppPreferences;
  readonly needsRewrite: boolean;
}

export const APP_PREFERENCES_SCHEMA_VERSION = 1;
export const APP_PREFERENCES_STORAGE_KEY = STORAGE_KEYS.APP_PREFERENCES;

const DEFAULT_SUBTITLE_STYLE: AppSubtitleStylePreferences = Object.freeze({
  fontSize: 'medium',
  color: '#ffffff',
  backgroundOpacity: 0.75,
  edgeStyle: 'drop-shadow',
});

/** Explicit first-run defaults applied when no persisted data is valid. */
export const DEFAULT_APP_PREFERENCES: AppPreferences = Object.freeze({
  theme: 'dark',
  brandTheme: 'default',
  subtitleStyle: DEFAULT_SUBTITLE_STYLE,
  audioLang: 'default',
  subtitleLang: 'off',
  playbackRate: 1,
  volume: 1,
  muted: false,
  autoplayNext: false,
  maxBandwidthBps: null,
  activeServerId: null,
  activeProfileId: null,
});

const sanitizeLabel = (value: unknown, fallback: string, maxLen = 64): string => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxLen ? trimmed : fallback;
};

const sanitizeNullableId = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 128 ? trimmed : null;
};

const sanitizeNumber = (value: unknown, min: number, max: number, fallback: number): number => {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max ? value : fallback;
};

const sanitizeMaxBandwidth = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
};

/** Sanitizes a candidate `subtitleStyle` record into a frozen `AppSubtitleStylePreferences`. */
export const sanitizeSubtitleStyle = (raw: unknown): AppSubtitleStylePreferences => {
  if (!isRecord(raw)) return DEFAULT_SUBTITLE_STYLE;
  return Object.freeze({
    fontSize: sanitizeLabel(raw['fontSize'], DEFAULT_SUBTITLE_STYLE.fontSize, 32),
    color: sanitizeLabel(raw['color'], DEFAULT_SUBTITLE_STYLE.color, 32),
    backgroundOpacity: sanitizeNumber(raw['backgroundOpacity'], 0, 1, DEFAULT_SUBTITLE_STYLE.backgroundOpacity),
    edgeStyle: sanitizeLabel(raw['edgeStyle'], DEFAULT_SUBTITLE_STYLE.edgeStyle, 32),
  });
};

/** Normalizes any candidate record into a complete, immutable `AppPreferences` snapshot. */
export const sanitizeAppPreferences = (raw: unknown): AppPreferences => {
  if (!isRecord(raw)) return DEFAULT_APP_PREFERENCES;
  const d = DEFAULT_APP_PREFERENCES;
  return Object.freeze({
    theme: raw['theme'] === 'light' || raw['theme'] === 'dark' ? raw['theme'] : d.theme,
    brandTheme: sanitizeLabel(raw['brandTheme'], d.brandTheme, 64),
    subtitleStyle: sanitizeSubtitleStyle(raw['subtitleStyle']),
    audioLang: sanitizeLabel(raw['audioLang'], d.audioLang, 64),
    subtitleLang: sanitizeLabel(raw['subtitleLang'], d.subtitleLang, 64),
    playbackRate: sanitizeNumber(raw['playbackRate'], 0.25, 4, d.playbackRate),
    volume: sanitizeNumber(raw['volume'], 0, 1, d.volume),
    muted: typeof raw['muted'] === 'boolean' ? raw['muted'] : d.muted,
    autoplayNext: typeof raw['autoplayNext'] === 'boolean' ? raw['autoplayNext'] : d.autoplayNext,
    maxBandwidthBps: sanitizeMaxBandwidth(raw['maxBandwidthBps']),
    activeServerId: sanitizeNullableId(raw['activeServerId']),
    activeProfileId: sanitizeNullableId(raw['activeProfileId']),
  });
};

/** Parses raw JSON without throwing; handles corruption, partial fields, and future versions. */
export const parseStoredAppPreferences = (raw: string | null): ParsedAppPreferences => {
  if (raw === null) return { preferences: DEFAULT_APP_PREFERENCES, needsRewrite: true };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { preferences: DEFAULT_APP_PREFERENCES, needsRewrite: true };
  }
  if (!isRecord(parsed)) return { preferences: DEFAULT_APP_PREFERENCES, needsRewrite: true };

  const version = Number(parsed['schemaVersion']) || 0;
  if (version > APP_PREFERENCES_SCHEMA_VERSION) {
    return { preferences: DEFAULT_APP_PREFERENCES, needsRewrite: false };
  }

  const candidate: unknown = 'preferences' in parsed ? parsed['preferences'] : parsed;
  if (!isRecord(candidate)) return { preferences: DEFAULT_APP_PREFERENCES, needsRewrite: true };

  return {
    preferences: sanitizeAppPreferences(candidate),
    needsRewrite: version !== APP_PREFERENCES_SCHEMA_VERSION,
  };
};

/** Serializes an `AppPreferences` snapshot into the deterministic versioned JSON envelope. */
export const serializeAppPreferences = (prefs: AppPreferences): string => {
  return JSON.stringify({
    schemaVersion: APP_PREFERENCES_SCHEMA_VERSION,
    preferences: prefs,
  });
};
