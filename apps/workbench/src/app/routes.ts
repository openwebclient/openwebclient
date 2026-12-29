import { matchRoutePattern, type RouteDefinition } from '@build-once-spa/client-router';
import { renderHomeView } from '../routes/home/index.ts';
import type { WorkbenchViewId, WorkbenchViewRenderer } from '../shared/index.ts';

/** 1:1 Workbench route entry pairing a URL pattern with its view ID and optional eager renderer. */
export interface WorkbenchRouteDefinition extends RouteDefinition<WorkbenchViewId> {
  readonly view: WorkbenchViewId;
  readonly render?: WorkbenchViewRenderer;
  readonly label?: string;
}

/** Primary navigation destination rendered inside `<sbc-side-nav>`. */
export interface WorkbenchNavItem {
  readonly path: string;
  readonly label: string;
}

const HOME_ROUTE: WorkbenchRouteDefinition = Object.freeze({
  path: '/',
  view: 'home',
  render: renderHomeView,
});

/** Canonical 1:1 Workbench route table mapping every URL to its view ID (non-home views lazy-loaded). */
export const WORKBENCH_ROUTES: ReadonlyArray<WorkbenchRouteDefinition> = Object.freeze([
  HOME_ROUTE,
  Object.freeze({ path: '/browse', view: 'browse' }),
  Object.freeze({ path: '/live-tv', view: 'live-tv' }),
  Object.freeze({ path: '/open-media', view: 'open-media' }),
  Object.freeze({ path: '/comics', view: 'comics' }),
  Object.freeze({ path: '/details/:id', view: 'details' }),
  Object.freeze({ path: '/library/:category', view: 'library' }),
  Object.freeze({ path: '/player', view: 'player' }),
  Object.freeze({ path: '/player/:id', view: 'player' }),
  Object.freeze({ path: '/search', view: 'search' }),
  Object.freeze({ path: '/watchlist', view: 'watchlist' }),
  Object.freeze({ path: '/profiles', view: 'profiles' }),
  Object.freeze({ path: '/settings', view: 'settings' }),
]);

/** Primary navigation links surfaced in the Workbench `<sbc-side-nav>`. */
export const WORKBENCH_NAV_ITEMS: ReadonlyArray<WorkbenchNavItem> = Object.freeze([
  Object.freeze({ path: '/', label: 'Home' }),
  Object.freeze({ path: '/browse', label: 'Browse' }),
  Object.freeze({ path: '/live-tv', label: 'Live TV' }),
  Object.freeze({ path: '/comics', label: 'Comics & Manga' }),
  Object.freeze({ path: '/watchlist', label: 'My List' }),
  Object.freeze({ path: '/open-media', label: 'Open Media' }),
  Object.freeze({ path: '/player', label: 'Video Player' }),
  Object.freeze({ path: '/search', label: 'Search' }),
  Object.freeze({ path: '/settings', label: 'Settings' }),
]);

/** Canonical Workbench route match with decoded params, defaulting to Home when unmatched. */
export interface WorkbenchRouteMatch {
  readonly matched: WorkbenchRouteDefinition;
  readonly params: Readonly<Record<string, string>>;
}

const WORKBENCH_ROUTES_BY_PATH: ReadonlyMap<string, WorkbenchRouteDefinition> = new Map(
  WORKBENCH_ROUTES.map((route) => [route.path, route]),
);
const WORKBENCH_ROUTES_BY_VIEW: ReadonlyMap<string, WorkbenchRouteDefinition> = new Map(
  WORKBENCH_ROUTES.map((route) => [route.view, route]),
);

/** Resolves an application path through shared route matching onto its canonical Workbench route. */
export const resolveWorkbenchRoute = (appPath: string): WorkbenchRouteMatch => {
  const { matched, params } = matchRoutePattern(WORKBENCH_ROUTES, appPath);
  const canonical =
    matched !== null
      ? WORKBENCH_ROUTES_BY_PATH.get(matched.path) ??
        WORKBENCH_ROUTES_BY_VIEW.get(matched.view ?? '') ??
        HOME_ROUTE
      : HOME_ROUTE;
  return { matched: canonical, params };
};

/** Resolves a router match onto its canonical `WorkbenchRouteDefinition`, defaulting to Home. */
export const resolveMatchedWorkbenchRoute = (matched: RouteDefinition | null): WorkbenchRouteDefinition => {
  if (!matched) return HOME_ROUTE;
  return (
    WORKBENCH_ROUTES_BY_PATH.get(matched.path) ??
    WORKBENCH_ROUTES_BY_VIEW.get(matched.view ?? '') ??
    HOME_ROUTE
  );
};

/** Maps the active path and playback state onto the canonical `<sbc-side-nav>` active path. */
export const resolveWorkbenchNavPath = (route: string, isLivePlayback: boolean): string => {
  const { matched } = resolveWorkbenchRoute(route);

  if (matched.view === 'player' || route === '/player' || route.startsWith('/player/')) {
    return isLivePlayback ? '/live-tv' : '/player';
  }

  if (
    matched.view === 'details' ||
    matched.view === 'library' ||
    route.startsWith('/details/') ||
    route.startsWith('/library/')
  ) {
    return '/browse';
  }

  return route;
};
