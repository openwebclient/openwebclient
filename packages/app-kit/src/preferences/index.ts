export {
  APP_PREFERENCES_SCHEMA_VERSION,
  APP_PREFERENCES_STORAGE_KEY,
  DEFAULT_APP_PREFERENCES,
  parseStoredAppPreferences,
  sanitizeAppPreferences,
  sanitizeSubtitleStyle,
  serializeAppPreferences,
  type AppPreferences,
  type AppPreferencesPatch,
  type AppSubtitleStylePreferences,
  type AppThemeMode,
  type ParsedAppPreferences,
} from './preferencesSchema.ts';
export {
  createAppPreferencesStore,
  type AppPreferencesListener,
  type AppPreferencesStorageLike,
  type AppPreferencesStore,
  type AppPreferencesStoreOptions,
  type AppPreferencesUnsubscribe,
} from './preferencesStore.ts';
export { bindAppPreferencesToStore } from './preferencesBridge.ts';
