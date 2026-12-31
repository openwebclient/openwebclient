import { compileRoutes } from './compileRoutes.ts';
import { CORE_ROUTE_SLICES, EXTENDED_ROUTE_SLICES } from './slices.ts';
import type { AppRouteMeta, CompiledRoute, CoreAppViewId, ExtendedAppViewId, SharedAppViewId } from './types.ts';

/**
 * Canonical core application route table compiled from `CORE_ROUTE_SLICES`.
 * @deprecated Use `compileRoutes(CORE_ROUTE_SLICES)` instead. sunset: 1.0.0
 */
export const CORE_APP_ROUTES: ReadonlyArray<CompiledRoute<CoreAppViewId>> = /*#__PURE__*/ compileRoutes(CORE_ROUTE_SLICES);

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

/**
 * Full 39-view shared route table combining `CORE_APP_ROUTES` and `EXTENDED_APP_ROUTES`.
 * @deprecated Use `compileRoutes(ALL_ROUTE_SLICES)` instead. sunset: 1.0.0
 */
export const ALL_APP_ROUTES: ReadonlyArray<CompiledRoute<SharedAppViewId>> = /*#__PURE__*/ Object.freeze([
  ...CORE_APP_ROUTES,
  ...EXTENDED_APP_ROUTES,
]);

/** Merges optional composer extension routes with `CORE_ROUTE_SLICES`, preserving extension overrides by path. */
export const extendAppRoutes = <TExtra extends AppRouteMeta>(
  extensionRoutes: ReadonlyArray<TExtra>,
  baseRoutes: ReadonlyArray<AppRouteMeta> = compileRoutes(CORE_ROUTE_SLICES),
): ReadonlyArray<AppRouteMeta | TExtra> => {
  const overridden = new Set(extensionRoutes.map((route) => route.path));
  const core = baseRoutes.filter((route) => !overridden.has(route.path));
  return Object.freeze([...core, ...extensionRoutes]);
};
