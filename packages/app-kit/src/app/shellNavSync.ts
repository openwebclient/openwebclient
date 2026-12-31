import { ALL_ROUTE_SLICES, compileRoutes, resolveNavPath } from '../routing/index.ts';
import type { MountOpenClientShellOptions, ShellRouteRenderInput, ShellSideNavLike } from './types.ts';

/** Synchronizes `<sbc-side-nav>` active path, utility state, and profile shortcut. */
export const syncShellSideNavState = (
  navEl: ShellSideNavLike | null | undefined,
  routes: MountOpenClientShellOptions['routes'],
  input: ShellRouteRenderInput,
  onUtilityState: MountOpenClientShellOptions['onUtilityState'],
): void => {
  if (!navEl) return;
  navEl.activePath = resolveNavPath(
    routes ?? compileRoutes(ALL_ROUTE_SLICES),
    input.route,
    Boolean(input.isLivePlayback),
  );

  const util = onUtilityState?.({ view: input.view, route: input.route, isLivePlayback: Boolean(input.isLivePlayback) });
  if (!util) return;

  navEl.utilityState = {
    enabled: true,
    themeMode: util.themeMode ?? 'dark',
    inspectorOpen: Boolean(util.inspectorOpen),
    devToolsOpen: Boolean(util.devToolsOpen),
  };

  if (util.profileName) {
    navEl.profile = {
      label: util.profileName,
      initials: util.profileName.slice(0, 2),
      path: '/profiles',
      ...(util.profileMode ? { mode: util.profileMode } : {}),
    };
  }
};
