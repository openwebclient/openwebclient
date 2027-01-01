import { ALL_ROUTE_SLICES, compileRoutes, resolveNavPath, type AppViewId } from '../routing/index.ts';
import type { MountOpenClientShellOptions, ShellRouteRenderInput, ShellSideNavLike } from './types/index.ts';

/** Synchronizes `<sbc-side-nav>` active path, utility state, and profile shortcut. */
export const syncShellSideNavState = <TCtx = unknown, TView extends AppViewId = AppViewId>(
  navEl: ShellSideNavLike | null | undefined,
  routes: MountOpenClientShellOptions<TCtx, TView>['routes'],
  input: ShellRouteRenderInput<TCtx, TView>,
  onUtilityState: MountOpenClientShellOptions<TCtx, TView>['onUtilityState'],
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
