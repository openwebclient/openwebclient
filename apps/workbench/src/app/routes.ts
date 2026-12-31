import type { RouteDefinition } from '@build-once-spa/client-router';
import {
  ALL_ROUTE_SLICES,
  bindRouteLoaders,
  buildAppNavItems,
  compileRoutes,
  resolveAppRoute,
  resolveMatchedAppRoute,
  resolveNavPath,
  type AppNavItem,
  type AppRouteMatch,
  type AppViewId,
  type BoundRoute,
} from '@openwebclient/app-kit/routing';
import type { WorkbenchViewRenderContext } from '../shared/index.ts';
import { areComponentsLoadedForView, ensureComponentsForView } from '#src/components/lazyRegistry.js';
import { workbenchViewRegistry } from './viewRegistry.ts';

/** 1:1 Workbench route entry pairing a URL pattern with 1-hop compiled metadata and a lazy view loader. */
export interface WorkbenchRouteDefinition
  extends RouteDefinition<AppViewId>, BoundRoute<WorkbenchViewRenderContext, AppViewId> {
  readonly view: AppViewId;
}

const boundRoutes = bindRouteLoaders(compileRoutes(ALL_ROUTE_SLICES), workbenchViewRegistry, {
  ensureComponentsForView,
  areComponentsLoadedForView,
});

/** Canonical 1:1 Workbench route table compiled from `ALL_ROUTE_SLICES` and bound to `workbenchViewRegistry`. */
export const WORKBENCH_ROUTES: ReadonlyArray<WorkbenchRouteDefinition> = Object.freeze(
  boundRoutes.map((route): WorkbenchRouteDefinition => Object.freeze({ ...route })),
);

const firstRoute = WORKBENCH_ROUTES[0];
if (!firstRoute) throw new Error('WORKBENCH_ROUTES must not be empty');
const HOME_ROUTE: WorkbenchRouteDefinition = firstRoute;

/** Primary navigation links surfaced in the Workbench `<sbc-side-nav>`. */
export const WORKBENCH_NAV_ITEMS: ReadonlyArray<AppNavItem> = Object.freeze(
  buildAppNavItems({ includePlayer: true }).map((item) => Object.freeze(item)),
);

/** Resolves an application path through shared `@openwebclient/app-kit/routing` matching. */
export const resolveWorkbenchRoute = (appPath: string): AppRouteMatch<WorkbenchRouteDefinition> =>
  resolveAppRoute(WORKBENCH_ROUTES, appPath, HOME_ROUTE);

/** Resolves a router match onto its canonical `WorkbenchRouteDefinition`, defaulting to Home. */
export const resolveMatchedWorkbenchRoute = (matched: RouteDefinition | null): WorkbenchRouteDefinition =>
  resolveMatchedAppRoute(WORKBENCH_ROUTES, matched, HOME_ROUTE);

/** Maps the active path and playback state onto the canonical `<sbc-side-nav>` active path. */
export const resolveWorkbenchNavPath = (route: string, isLivePlayback: boolean): string =>
  resolveNavPath(WORKBENCH_ROUTES, route, isLivePlayback);
