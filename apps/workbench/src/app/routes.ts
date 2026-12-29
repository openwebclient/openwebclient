import type { RouteDefinition } from '@build-once-spa/client-router';
import {
  ALL_APP_ROUTES,
  CORE_HOME_ROUTE,
  buildAppNavItems,
  resolveAppRoute,
  resolveMatchedAppRoute,
  resolveNavPath,
  type AppNavItem,
  type AppRouteMatch,
} from '@openwebclient/app-kit/routing';
import { renderHomeView } from '../routes/home/index.ts';
import type { WorkbenchViewId, WorkbenchViewRenderer } from '../shared/index.ts';

/** 1:1 Workbench route entry pairing a URL pattern with its view ID and optional eager renderer. */
export interface WorkbenchRouteDefinition extends RouteDefinition<WorkbenchViewId> {
  readonly view: WorkbenchViewId;
  readonly render?: WorkbenchViewRenderer;
  readonly label?: string;
}

/** Primary navigation destination rendered inside `<sbc-side-nav>`. */
export type WorkbenchNavItem = AppNavItem;

const HOME_ROUTE: WorkbenchRouteDefinition = Object.freeze({
  path: CORE_HOME_ROUTE.path,
  view: 'home',
  render: renderHomeView,
});

/** Canonical 1:1 Workbench route table derived from `@openwebclient/app-kit/routing` (`ALL_APP_ROUTES`). */
export const WORKBENCH_ROUTES: ReadonlyArray<WorkbenchRouteDefinition> = Object.freeze(
  ALL_APP_ROUTES.map((route) => {
    if (route.path === '/') return HOME_ROUTE;
    return Object.freeze({ path: route.path, view: route.view });
  }),
);

/** Primary navigation links surfaced in the Workbench `<sbc-side-nav>`. */
export const WORKBENCH_NAV_ITEMS: ReadonlyArray<WorkbenchNavItem> = Object.freeze(
  buildAppNavItems({ includePlayer: true }).map((item) => Object.freeze(item)),
);

/** Canonical Workbench route match with decoded params, defaulting to Home when unmatched. */
export type WorkbenchRouteMatch = AppRouteMatch<WorkbenchRouteDefinition>;

/** Resolves an application path through shared `@openwebclient/app-kit/routing` matching. */
export const resolveWorkbenchRoute = (appPath: string): WorkbenchRouteMatch =>
  resolveAppRoute(WORKBENCH_ROUTES, appPath, HOME_ROUTE);

/** Resolves a router match onto its canonical `WorkbenchRouteDefinition`, defaulting to Home. */
export const resolveMatchedWorkbenchRoute = (matched: RouteDefinition | null): WorkbenchRouteDefinition =>
  resolveMatchedAppRoute(WORKBENCH_ROUTES, matched, HOME_ROUTE);

/** Maps the active path and playback state onto the canonical `<sbc-side-nav>` active path. */
export const resolveWorkbenchNavPath = (route: string, isLivePlayback: boolean): string =>
  resolveNavPath(WORKBENCH_ROUTES, route, isLivePlayback);
