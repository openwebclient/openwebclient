import {
  applyDisplayTheme,
  DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  resolveInitialTheme,
} from '@openwebclient/ui-tokens/display-theme';
import { syncThemeFavicon } from '../shared/themeFavicon.ts';
import {
  WORKBENCH_UTILITY_ACTION,
  type WorkbenchThemeMode,
  type WorkbenchUtilityAction,
} from '../shared/index.ts';

/** Minimal dependencies required to execute workbench shell utility actions. */
export interface WorkbenchUtilityActionDeps {
  readonly layoutInspectorEl: { open: boolean } | null;
  readonly devTools: { isOpen: () => boolean; close: () => void; toggle: () => void };
  readonly updateTheme: (theme: WorkbenchThemeMode) => void;
  readonly renderState: () => void;
  readonly rootElement?: { getAttribute: (name: string) => string | null } | null;
  readonly applyTheme?: (theme: WorkbenchThemeMode, storageKey: string) => void;
}

/** Reads the current shell utility state for header/drawer controls. */
export const readWorkbenchUtilityState = (deps: {
  readonly layoutInspectorEl: { open: boolean } | null;
  readonly devTools: { isOpen: () => boolean };
  readonly profileName?: string | undefined;
  readonly rootElement?: { getAttribute: (name: string) => string | null } | null;
}) => {
  const t = (deps.rootElement ?? document.documentElement).getAttribute('data-theme');
  return {
    themeMode: t === 'light' || t === 'dark' ? t : resolveInitialTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY),
    inspectorOpen: Boolean(deps.layoutInspectorEl?.open),
    devToolsOpen: deps.devTools.isOpen(),
    profileName: deps.profileName || 'Household Profile',
  };
};

/** Handles shell utility actions (`toggle-theme`, `toggle-inspector`, `toggle-devtools`). */
export const handleWorkbenchUtilityAction = (action: WorkbenchUtilityAction, deps: WorkbenchUtilityActionDeps): void => {
  if (action === WORKBENCH_UTILITY_ACTION.TOGGLE_THEME) {
    const root = deps.rootElement ?? document.documentElement;
    const nextTheme = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    (deps.applyTheme ?? applyDisplayTheme)(nextTheme, DEFAULT_DISPLAY_THEME_STORAGE_KEY);

    syncThemeFavicon(
      nextTheme === 'light'
        ? { id: 'daylight-cinema', accent: '#b91c1c', accentStrong: '#991b1b' }
        : { id: 'midnight-cinema', accent: '#e50914', accentStrong: '#ff3b47' },
    );
    deps.updateTheme(nextTheme);
    deps.renderState();
    return;
  }
  if (action === WORKBENCH_UTILITY_ACTION.TOGGLE_INSPECTOR && deps.layoutInspectorEl) {
    if (deps.devTools.isOpen()) deps.devTools.close();
    deps.layoutInspectorEl.open = !deps.layoutInspectorEl.open;
    deps.renderState();
    return;
  }
  if (action === WORKBENCH_UTILITY_ACTION.TOGGLE_DEVTOOLS) {
    if (deps.layoutInspectorEl?.open) deps.layoutInspectorEl.open = false;
    deps.devTools.toggle();
    deps.renderState();
  }
};
