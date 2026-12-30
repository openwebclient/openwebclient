import type { SubtitleStyleOptions } from '@openwebclient/data-types/player';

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

/** Minimal synchronous Web Storage subset accepted by `createAppPreferencesStore`. */
export interface AppPreferencesStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}
