export {
  APP_PREFERENCES_SCHEMA_VERSION,
  APP_PREFERENCES_STORAGE_KEY,
  DEFAULT_APP_PREFERENCES,
} from './preferencesDefaults.ts';
export type {
  AppPreferences,
  AppPreferencesPatch,
  AppPreferencesStorageLike,
  AppSubtitleStylePreferences,
  AppThemeMode,
  ParsedAppPreferences,
} from './types.ts';
export {
  parseStoredAppPreferences,
  sanitizeAppPreferences,
  sanitizeSubtitleStyle,
  serializeAppPreferences,
} from './preferencesSchema.ts';
export {
  createAppPreferencesStore,
  type AppPreferencesListener,
  type AppPreferencesStore,
  type AppPreferencesStoreOptions,
  type AppPreferencesUnsubscribe,
} from './preferencesStore.ts';
export { bindAppPreferencesToStore } from './preferencesBridge.ts';
