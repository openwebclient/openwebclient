import {
  DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  resolveInitialTheme,
  type SbcLayoutInspector,
  type SbcSideNav,
} from '#src/index.js';
import type { WorkbenchSampleItem } from '../sampleItems.ts';

/** Updates `<sbc-side-nav>` active path, utility state, and profile shortcut. */
export function syncWorkbenchSideNav(
  navEl: SbcSideNav | null,
  route: string,
  activePlayingItem: WorkbenchSampleItem | null,
  layoutInspectorEl: SbcLayoutInspector | null,
  devToolsOpen: boolean,
  profileName: string,
): void {
  if (!navEl) return;
  const themeAttr = document.documentElement.getAttribute('data-theme');
  const activeThemeMode =
    themeAttr === 'light' || themeAttr === 'dark' ? themeAttr : resolveInitialTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY);
  const isPlayerRoute = route === '/player' || route.startsWith('/player/');

  navEl.activePath =
    isPlayerRoute && activePlayingItem?.isLive
      ? '/live-tv'
      : isPlayerRoute
        ? '/player'
        : route.startsWith('/details/') || route.startsWith('/library/')
          ? '/browse'
          : route;

  navEl.utilityState = {
    enabled: true,
    themeMode: activeThemeMode,
    inspectorOpen: Boolean(layoutInspectorEl?.open),
    devToolsOpen,
  };
  navEl.profile = { label: profileName, initials: profileName.slice(0, 2), path: '/profiles' };
}
