import { APP_KIT_ERROR_CODE, AppKitError } from '../errors/index.ts';
import { bindRouteLoaders, compileRoutes, type BindRouteLoadersOptions } from './compileRoutes.ts';
import { resolveAppRoute, resolveMatchedAppRoute, resolveNavPath } from './resolveRoute.ts';
import type { RouteSlice } from './routeSlice.ts';
import type { AppRouteMatch, AppViewId, BoundRoute } from './types.ts';
import { APP_VIEW_ID } from './viewIds.ts';
import type { TieredViewRegistry } from './viewRegistry.ts';

/** Configuration for `createBoundRouteResolver`. */
export interface BoundRouteResolverOptions<
  TCtx = unknown,
  TView extends AppViewId = AppViewId,
> extends BindRouteLoadersOptions<TView> {
  readonly slices: ReadonlyArray<RouteSlice<TView>>;
  readonly registry: TieredViewRegistry<TCtx, TView>;
  readonly defaultViewId?: AppViewId;
}

/** Frozen 1-hop route resolver bound to a `TieredViewRegistry` and optional component preloading hooks. */
export interface BoundRouteResolver<
  TCtx = unknown,
  TView extends AppViewId = AppViewId,
> {
  readonly routes: ReadonlyArray<BoundRoute<TCtx, TView>>;
  readonly fallbackRoute: BoundRoute<TCtx, TView>;
  readonly resolveRoute: (appPath: string) => AppRouteMatch<BoundRoute<TCtx, TView>>;
  readonly resolveMatchedRoute: (
    matched: { readonly path?: string; readonly view?: string } | null,
  ) => BoundRoute<TCtx, TView>;
  readonly resolveNavPath: (route: string, isLivePlayback: boolean) => string;
}

/** Compiles route slices, binds lazy view/component loaders, and returns a frozen 1-hop route resolver. */
export const createBoundRouteResolver = <
  TCtx = unknown,
  TView extends AppViewId = AppViewId,
>(
  options: BoundRouteResolverOptions<TCtx, TView>,
): BoundRouteResolver<TCtx, TView> => {
  const {
    slices,
    registry,
    defaultViewId = APP_VIEW_ID.HOME,
    ensureComponentsForView,
    areComponentsLoadedForView,
  } = options;

  const routes = bindRouteLoaders(compileRoutes(slices), registry, {
    ensureComponentsForView,
    areComponentsLoadedForView,
  });

  const fallbackRoute = routes.find((route) => route.view === defaultViewId) ?? routes[0];
  if (!fallbackRoute) {
    throw new AppKitError(
      APP_KIT_ERROR_CODE.MISSING_FALLBACK_ROUTE,
      `BoundRouteResolver requires at least one route (missing defaultViewId "${defaultViewId}")`,
    );
  }

  return Object.freeze({
    routes,
    fallbackRoute,
    resolveRoute: (appPath: string): AppRouteMatch<BoundRoute<TCtx, TView>> =>
      resolveAppRoute(routes, appPath, fallbackRoute),
    resolveMatchedRoute: (
      matched: { readonly path?: string; readonly view?: string } | null,
    ): BoundRoute<TCtx, TView> => resolveMatchedAppRoute(routes, matched, fallbackRoute),
    resolveNavPath: (route: string, isLivePlayback: boolean): string =>
      resolveNavPath(routes, route, isLivePlayback),
  });
};
