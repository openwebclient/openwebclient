import type { RouteDefinition } from '@build-once-spa/client-router';
import {
  CORE_APP_ROUTES,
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

const WORKBENCH_ROUTE_PATHS: ReadonlyArray<string> = [
  '/',
  '/browse',
  '/live-tv',
  '/open-media',
  '/comics',
  '/reader',
  '/reader/:id',
  '/details/:id',
  '/library/:category',
  '/player',
  '/player/:id',
  '/search',
  '/watchlist',
  '/profiles',
  '/settings',
];

const CORE_BY_PATH = new Map(CORE_APP_ROUTES.map((route) => [route.path, route]));

const HOME_ROUTE: WorkbenchRouteDefinition = Object.freeze({
  path: CORE_HOME_ROUTE.path,
  view: 'home',
  render: renderHomeView,
});

/** Canonical 1:1 Workbench route table derived from `@openwebclient/app-kit/routing`. */
export const WORKBENCH_ROUTES: ReadonlyArray<WorkbenchRouteDefinition> = Object.freeze(
  WORKBENCH_ROUTE_PATHS.map((path) => {
    if (path === '/') return HOME_ROUTE;
    if (path === '/reader' || path === '/reader/:id') return Object.freeze({ path, view: 'reader' });
    const core = CORE_BY_PATH.get(path);
    const holder: object = { view: core?.view ?? 'home' };
    const view: WorkbenchViewId = Reflect.get(holder, 'view');
    return Object.freeze({ path, view });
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
export const resolveWorkbenchNavPath = (route: string, isLivePlayback: boolean): string => {
  if (route === '/reader' || route.startsWith('/reader/')) return '/comics';
  return resolveNavPath(WORKBENCH_ROUTES, route, isLivePlayback);
};
