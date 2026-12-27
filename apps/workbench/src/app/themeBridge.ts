import {
  bindThemeToggle,
  initOpenClientTheme,
} from '@openwebclient/app-kit/shell';
import type { SbcThemeMode, SbcThemeToggle, ThemeDefinition } from '#src/index.js';

/** Initializes the active brand preset and display polarity (respecting `?theme=` and saved preference). */
export function initWorkbenchTheme(): ThemeDefinition {
  return initOpenClientTheme();
}

/** Binds the canonical `<sbc-theme-toggle>` dock control to Workbench display theme state. */
export function bindWorkbenchThemeToggle(
  toggleEl: SbcThemeToggle | null,
  onChange?: (mode: SbcThemeMode) => void,
): void {
  bindThemeToggle(toggleEl, onChange);
}
