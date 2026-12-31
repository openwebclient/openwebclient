import type { RouteSlice } from './routeSlice.ts';
import type { AppViewId, BoundRoute, CompiledRoute } from './types.ts';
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

/** Binds lazy view loaders from `registry` onto each `CompiledRoute` for 1-hop `matched.loadView()` resolution. */
export const bindRouteLoaders = <TCtx = unknown, TView extends AppViewId = AppViewId>(
  routes: ReadonlyArray<CompiledRoute<TView>>,
  registry: TieredViewRegistry<TCtx, TView>,
): ReadonlyArray<BoundRoute<TCtx, TView>> =>
  Object.freeze(
    routes.map((route) =>
      Object.freeze({
        ...route,
        loadView: (): Promise<ResolvedViewEntry<TCtx>> => registry.load(route.view),
      }),
    ),
  );
