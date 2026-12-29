import {
  bindThemeToggle,
  initOpenClientTheme,
} from '@openwebclient/app-kit/shell/theme';
import type { SbcThemeMode, ThemeDefinition } from '@openwebclient/ui-tokens';
import type { SbcThemeToggle } from '@openwebclient/ui-chrome';

const LIFTED_SHELL_STYLE_ID = 'workbench-lifted-shell-styles';

/** Mounts the lifted cinema shell CSS tokens and chrome rules once into `document.head` (SSR-safe). */
export const ensureWorkbenchLiftedShellStyles = (): void => {
  if (
    typeof document === 'undefined' ||
    !document.head ||
    document.getElementById('openclient-shell-css') ||
    document.getElementById(LIFTED_SHELL_STYLE_ID)
  ) {
    return;
  }
  void Promise.all([
    import('@openwebclient/ui-tokens/shell'),
    import('@openwebclient/ui-chrome/shell'),
  ]).then(([{ SBC_CINEMA_SHELL_CSS }, { APP_SHELL_STYLES }]) => {
    if (document.getElementById(LIFTED_SHELL_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = LIFTED_SHELL_STYLE_ID;
    style.textContent = `${SBC_CINEMA_SHELL_CSS}\n${APP_SHELL_STYLES}`;
    document.head.appendChild(style);
  });
};

/** Initializes the active brand preset and display polarity (respecting `?theme=` and saved preference). */
export const initWorkbenchTheme = (): ThemeDefinition => {
  ensureWorkbenchLiftedShellStyles();
  return initOpenClientTheme();
};

/** Binds the canonical `<sbc-theme-toggle>` dock control to Workbench display theme state. */
export const bindWorkbenchThemeToggle = (
  toggleEl: SbcThemeToggle | null,
  onChange?: (mode: SbcThemeMode) => void,
): void => {
  bindThemeToggle(toggleEl, onChange);
};
