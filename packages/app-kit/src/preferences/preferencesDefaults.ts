import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import type { AppPreferences, AppSubtitleStylePreferences } from './types.ts';

/** Current persisted schema version for `AppPreferences` JSON envelopes. */
export const APP_PREFERENCES_SCHEMA_VERSION = 1;

/** Storage key used to persist `AppPreferences` in Web Storage. */
export const APP_PREFERENCES_STORAGE_KEY = STORAGE_KEYS.APP_PREFERENCES;

/** Default subtitle appearance preferences applied when no persisted values exist. */
export const DEFAULT_SUBTITLE_STYLE: AppSubtitleStylePreferences = Object.freeze({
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
