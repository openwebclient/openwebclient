import type { SbcLayoutInspector } from '@openwebclient/ui-chrome';
import type { SbcSideNav } from '@openwebclient/ui-kit';
import { DEFAULT_DISPLAY_THEME_STORAGE_KEY, resolveInitialTheme } from '@openwebclient/ui-tokens/display-theme';
import type { WorkbenchSampleItem } from '../shared/index.ts';
import { resolveWorkbenchNavPath } from './routes.ts';

/** Updates `<sbc-side-nav>` active path, utility state, and profile shortcut. */
export const syncWorkbenchSideNav = (
  navEl: SbcSideNav | null,
  route: string,
  activePlayingItem: WorkbenchSampleItem | null,
  layoutInspectorEl: SbcLayoutInspector | null,
  devToolsOpen: boolean,
  profileName: string,
): void => {
  if (!navEl) return;
  const themeAttr = document.documentElement.getAttribute('data-theme');
  const activeThemeMode =
    themeAttr === 'light' || themeAttr === 'dark' ? themeAttr : resolveInitialTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY);
  navEl.activePath = resolveWorkbenchNavPath(route, Boolean(activePlayingItem?.isLive));

  navEl.utilityState = {
    enabled: true,
    themeMode: activeThemeMode,
    inspectorOpen: Boolean(layoutInspectorEl?.open),
    devToolsOpen,
  };
  navEl.profile = { label: profileName, initials: profileName.slice(0, 2), path: '/profiles' };
};
