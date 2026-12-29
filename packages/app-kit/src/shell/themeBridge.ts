import type { SbcThemeToggle } from '@openwebclient/ui-chrome';
import { SBC_EVENTS } from '@openwebclient/ui-tokens/events';
import {
  applyDisplayTheme,
  DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  resolveInitialTheme,
  type SbcThemeMode,
} from '@openwebclient/ui-tokens/display-theme';
import { applyTheme, DEFAULT_THEME_ID, type ThemeDefinition } from '@openwebclient/ui-tokens/theme';
import { getEventDetailRecord, readRecordString } from '@openwebclient/ui-kit/dom-utils';

/** Options configuring `initOpenClientTheme`. */
export interface InitOpenClientThemeOptions {
  readonly search?: string | undefined;
  readonly storageKey?: string | undefined;
  readonly defaultThemeId?: string | undefined;
}

/** Initializes the active brand preset and display polarity (respecting `?theme=` and persisted preference). */
export const initOpenClientTheme = (options: InitOpenClientThemeOptions = {}): ThemeDefinition => {
  const search = options.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const storageKey = options.storageKey ?? DEFAULT_DISPLAY_THEME_STORAGE_KEY;
  const params = search ? new URLSearchParams(search) : null;
  const queryTheme = params?.get('theme');

  const displayMode: SbcThemeMode =
    queryTheme === 'light' || queryTheme === 'dark' ? queryTheme : resolveInitialTheme(storageKey);

  const defaultPreset = options.defaultThemeId ?? DEFAULT_THEME_ID;
  const presetId = queryTheme && queryTheme !== 'light' && queryTheme !== 'dark' ? queryTheme : defaultPreset;
  const preset = applyTheme(presetId);

  applyDisplayTheme(displayMode, storageKey);
  return preset;
};

/** Binds a `<sbc-theme-toggle>` element to persistent display theme state and optional change listener. */
export const bindThemeToggle = (
  toggleEl: SbcThemeToggle | null,
  onChange?: (mode: SbcThemeMode) => void,
  storageKey = DEFAULT_DISPLAY_THEME_STORAGE_KEY,
): void => {
  if (!toggleEl) return;

  toggleEl.storageKey = storageKey;
  if (!onChange) return;

  toggleEl.addEventListener(SBC_EVENTS.THEME_CHANGE, (ev: Event) => {
    const mode = readRecordString(getEventDetailRecord(ev), 'mode');
    if (mode === 'light' || mode === 'dark') onChange(mode);
  });
};
