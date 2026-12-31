import type { RouteSlice } from './routeSlice.ts';
import { CORE_ROUTE_SLICES, EXTENDED_ROUTE_SLICES } from './slices.ts';
import type {
  AppRouteMeta,
  AppViewId,
  BoundRoute,
  CompiledRoute,
  CoreAppViewId,
  ExtendedAppViewId,
} from './types.ts';
import type { ResolvedViewEntry, TieredViewRegistry } from './viewRegistry.ts';

/** Expands canonical `RouteSlice` definitions into a flat, frozen `CompiledRoute` table with 1-hop metadata. */
export const compileRoutes = <TView extends AppViewId>(
  slices: ReadonlyArray<RouteSlice<TView>>,
): ReadonlyArray<CompiledRoute<TView>> => {
  const entries: CompiledRoute<TView>[] = [];
  for (const slice of slices) {
    for (const path of slice.paths) {
      entries.push(
        Object.freeze({
          path,
          view: slice.id,
          label: slice.label,
          tier: slice.tier,
          navGroup: slice.navGroup,
          componentGroups: slice.componentGroups,
          layoutVariant: slice.layoutVariant,
          mountPolicy: slice.mountPolicy,
          needsPlaybackEngine: slice.needsPlaybackEngine,
        }),
      );
    }
  }
  return Object.freeze(entries);
};

/** Optional component-group preloading hooks bound onto each `BoundRoute`. */
export interface BindRouteLoadersOptions<TView extends AppViewId = AppViewId> {
  readonly ensureComponentsForView?: ((view: TView) => Promise<unknown>) | undefined;
  readonly areComponentsLoadedForView?: ((view: TView) => boolean) | undefined;
}

/** Binds lazy view loaders (and optional component loaders) onto each `CompiledRoute` for 1-hop resolution. */
export const bindRouteLoaders = <TCtx = unknown, TView extends AppViewId = AppViewId>(
  routes: ReadonlyArray<CompiledRoute<TView>>,
  registry: TieredViewRegistry<TCtx, TView>,
  options?: BindRouteLoadersOptions<TView>,
): ReadonlyArray<BoundRoute<TCtx, TView>> => {
  const ensureFn = options?.ensureComponentsForView;
  const loadedFn = options?.areComponentsLoadedForView;
  return Object.freeze(
    routes.map((route) =>
      Object.freeze({
        ...route,
        loadView: (): Promise<ResolvedViewEntry<TCtx>> => registry.load(route.view),
        getCachedView: (): ResolvedViewEntry<TCtx> | null => registry.getCached(route.view),
        ...(ensureFn ? { ensureComponents: (): Promise<unknown> => ensureFn(route.view) } : {}),
        ...(loadedFn ? { areComponentsLoaded: (): boolean => loadedFn(route.view) } : {}),
      }),
    ),
  );
};

const homeSlice = CORE_ROUTE_SLICES[0];

/** Canonical core Home route entry used as the default unmatched fallback. */
export const CORE_HOME_ROUTE: CompiledRoute<CoreAppViewId> = /*#__PURE__*/ Object.freeze({
  path: homeSlice.paths[0],
  view: homeSlice.id,
  label: homeSlice.label,
  tier: homeSlice.tier,
  navGroup: homeSlice.navGroup,
  componentGroups: homeSlice.componentGroups,
  layoutVariant: homeSlice.layoutVariant,
  mountPolicy: homeSlice.mountPolicy,
  needsPlaybackEngine: homeSlice.needsPlaybackEngine,
});

/** Extended shared application routes compiled from `EXTENDED_ROUTE_SLICES`. */
export const EXTENDED_APP_ROUTES: ReadonlyArray<CompiledRoute<ExtendedAppViewId>> = /*#__PURE__*/ compileRoutes(EXTENDED_ROUTE_SLICES);

/** Merges optional composer extension routes with `CORE_ROUTE_SLICES`, preserving extension overrides by path. */
export const extendAppRoutes = <TExtra extends AppRouteMeta>(
  extensionRoutes: ReadonlyArray<TExtra>,
  baseRoutes: ReadonlyArray<AppRouteMeta> = compileRoutes(CORE_ROUTE_SLICES),
): ReadonlyArray<AppRouteMeta | TExtra> => {
  const overridden = new Set(extensionRoutes.map((route) => route.path));
  const core = baseRoutes.filter((route) => !overridden.has(route.path));
  return Object.freeze([...core, ...extensionRoutes]);
};
