import { APP_KIT_ERROR_CODE, AppKitError } from '../errors/index.ts';
import { CORE_HOME_ROUTE } from './compileRoutes.ts';
import { ROUTE_PATH } from './routePaths.ts';
import { ALL_ROUTE_SLICES } from './slices.ts';
import type { AppRouteMatch, AppRouteMeta } from './types.ts';
import { APP_VIEW_ID } from './viewIds.ts';

const NAV_GROUP_BY_VIEW: ReadonlyMap<string, string | null> = new Map(
  ALL_ROUTE_SLICES.map((slice) => [slice.id, slice.navGroup]),
);

const normalizePath = (rawPath: string): string => {
  const withoutHash = rawPath.split('#')[0] ?? rawPath;
  const withoutQuery = withoutHash.split('?')[0] ?? withoutHash;
  const trimmed = withoutQuery.trim();
  if (!trimmed || trimmed === '/') return '/';
  return trimmed.startsWith('/') ? trimmed.replace(/\/+$/, '') || '/' : `/${trimmed.replace(/\/+$/, '')}`;
};

const matchSegmentPattern = (
  pattern: string,
  targetPath: string,
): Readonly<Record<string, string>> | null => {
  if (pattern === '*') return {};
  const patternParts = pattern === '/' ? [] : pattern.slice(1).split('/');
  const targetParts = targetPath === '/' ? [] : targetPath.slice(1).split('/');
  if (patternParts.length !== targetParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    const p = patternParts[i] ?? '';
    const t = targetParts[i] ?? '';
    if (p.startsWith(':')) {
      const key = p.slice(1);
      if (!key || !t) return null;
      try {
        params[key] = decodeURIComponent(t);
      } catch {
        params[key] = t;
      }
    } else if (p !== t) {
      return null;
    }
  }
  return params;
};

const isTargetRoute = <TRoute extends AppRouteMeta>(r: AppRouteMeta): r is TRoute =>
  typeof r.path === 'string' && typeof r.view === 'string';

const defaultFallbackRoute = <TRoute extends AppRouteMeta>(): TRoute => {
  if (isTargetRoute<TRoute>(CORE_HOME_ROUTE)) return CORE_HOME_ROUTE;
  throw new AppKitError(
    APP_KIT_ERROR_CODE.MISSING_FALLBACK_ROUTE,
    'No fallback route available and CORE_HOME_ROUTE does not satisfy target route shape',
  );
};

/** Matches `appPath` against `routes`, returning the canonical route and decoded params. */
export const resolveAppRoute = <TRoute extends AppRouteMeta>(
  routes: ReadonlyArray<TRoute>,
  appPath: string,
  fallbackRoute?: TRoute,
): AppRouteMatch<TRoute> => {
  const normalized = normalizePath(appPath);
  const fallback = fallbackRoute ?? routes[0] ?? defaultFallbackRoute<TRoute>();

  for (const route of routes) {
    if (route.path === '*') continue;
    const params = matchSegmentPattern(route.path, normalized);
    if (params !== null) return { matched: route, params };
  }

  const wildcard = routes.find((route) => route.path === '*');
  return { matched: wildcard ?? fallback, params: {} };
};

/** Resolves a router match object onto its canonical route entry in `routes`. */
export const resolveMatchedAppRoute = <TRoute extends AppRouteMeta>(
  routes: ReadonlyArray<TRoute>,
  matched: { readonly path?: string; readonly view?: string } | null,
  fallbackRoute?: TRoute,
): TRoute => {
  const fallback = fallbackRoute ?? routes[0] ?? defaultFallbackRoute<TRoute>();
  if (!matched) return fallback;
  return (
    routes.find((route) => route.path === matched.path) ??
    routes.find((route) => matched.view !== undefined && route.view === matched.view) ??
    fallback
  );
};

/** Maps the active URL path and playback state onto the canonical `<sbc-side-nav>` active path using 1-hop `navGroup` when compiled. */
export const resolveNavPath = (
  routes: ReadonlyArray<AppRouteMeta>,
  route: string,
  isLivePlayback: boolean,
): string => {
  const { matched } = resolveAppRoute(routes, route);
  if (matched.view === APP_VIEW_ID.PLAYER) {
    return isLivePlayback ? ROUTE_PATH.LIVE_TV : ROUTE_PATH.PLAYER;
  }

  if ('navGroup' in matched) {
    return typeof matched.navGroup === 'string' ? matched.navGroup : route;
  }

  const navGroup = NAV_GROUP_BY_VIEW.get(matched.view);
  if (navGroup) return navGroup;

  return route;
};
