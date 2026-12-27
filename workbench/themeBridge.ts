import {
  applyDisplayTheme,
  applyTheme,
  DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  DEFAULT_THEME_ID,
  getEventDetailRecord,
  readRecordString,
  resolveInitialTheme,
  type SbcThemeMode,
  type SbcThemeToggle,
  type ThemeDefinition,
} from '../src/index.ts';

/** Initializes the active brand preset and display polarity (respecting `?theme=` and saved preference). */
export function initWorkbenchTheme(): ThemeDefinition {
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const queryTheme = params?.get('theme');
  const displayMode: SbcThemeMode =
    queryTheme === 'light' || queryTheme === 'dark'
      ? queryTheme
      : resolveInitialTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY);
  const presetId =
    queryTheme && queryTheme !== 'light' && queryTheme !== 'dark' ? queryTheme : DEFAULT_THEME_ID;

  const preset = applyTheme(presetId);
  applyDisplayTheme(displayMode, DEFAULT_DISPLAY_THEME_STORAGE_KEY);
  return preset;
}

/** Binds the canonical `<sbc-theme-toggle>` dock control to Workbench display theme state. */
export function bindWorkbenchThemeToggle(
  toggleEl: SbcThemeToggle | null,
  onChange?: (mode: SbcThemeMode) => void,
): void {
  if (!toggleEl) return;

  toggleEl.storageKey = DEFAULT_DISPLAY_THEME_STORAGE_KEY;
  if (onChange) {
    toggleEl.addEventListener('sbc-theme-change', (ev: Event) => {
      const mode = readRecordString(getEventDetailRecord(ev), 'mode');
      if (mode === 'light' || mode === 'dark') onChange(mode);
    });
  }
}
