import { isRecord } from '@openwebclient/primitives/guards';
import {
  APP_PREFERENCES_SCHEMA_VERSION,
  DEFAULT_APP_PREFERENCES,
  DEFAULT_SUBTITLE_STYLE,
} from './preferencesDefaults.ts';
import type {
  AppPreferences,
  AppSubtitleStylePreferences,
  ParsedAppPreferences,
} from './types.ts';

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
