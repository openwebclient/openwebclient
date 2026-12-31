import { ALL_ROUTE_SLICES } from './slices.ts';
import type { AppViewId, ComponentGroupId, RouteDescriptor, RouteSlice } from './types.ts';

const isRouteManifest = (
  map: Record<string, RouteDescriptor>,
): map is Record<AppViewId, RouteDescriptor> => ALL_ROUTE_SLICES.every((s) => s.id in map);

const buildManifest = (): Readonly<Record<AppViewId, RouteDescriptor>> => {
  const map: Record<string, RouteDescriptor> = {};
  for (const slice of ALL_ROUTE_SLICES) map[slice.id] = slice;
  if (!isRouteManifest(map)) throw new Error();
  return Object.freeze(map);
};

/**
 * Compile-time-exhaustive manifest of all 39 canonical OpenClient route views.
 * @deprecated Use `compileRoutes(ALL_ROUTE_SLICES)` for 1-hop route metadata. sunset: 1.0.0
 */
export const APP_ROUTE_MANIFEST: Readonly<Record<AppViewId, RouteDescriptor>> = /*#__PURE__*/ buildManifest();

/** Type guard checking whether an arbitrary string is a canonical `AppViewId`. */
export const isAppViewId = (value: string | undefined): value is AppViewId =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(APP_ROUTE_MANIFEST, value);

const isViewGroupMap = (
  map: Record<string, readonly ComponentGroupId[]>,
): map is Record<AppViewId, readonly ComponentGroupId[]> => ALL_ROUTE_SLICES.every((s) => s.id in map);

const buildViewComponentGroups = (): Readonly<Record<AppViewId, readonly ComponentGroupId[]>> => {
  const map: Record<string, readonly ComponentGroupId[]> = {};
  for (const slice of ALL_ROUTE_SLICES) map[slice.id] = slice.componentGroups;
  if (!isViewGroupMap(map)) throw new Error();
  return Object.freeze(map);
};

/**
 * Map from every `AppViewId` to its minimal lazy-loaded component groups.
 * @deprecated Use `matched.componentGroups` from `compileRoutes(...)` for 1-hop resolution. sunset: 1.0.0
 */
export const VIEW_COMPONENT_GROUPS: Readonly<Record<AppViewId, readonly ComponentGroupId[]>> = /*#__PURE__*/ buildViewComponentGroups();

/** Returns true when `view` requires the lazy playback engine (Shaka/HTML5 driver + media-core). */
export const needsPlaybackEngine = (view: string | undefined): boolean =>
  isAppViewId(view) ? APP_ROUTE_MANIFEST[view].needsPlaybackEngine : false;

/** Fail-fast assertion verifying every `RouteSlice.componentGroups` entry exists in `loaders`. */
export const assertRouteComponentGroupsCovered = (
  slices: ReadonlyArray<RouteSlice>,
  loaders: Readonly<Record<ComponentGroupId, unknown>>,
): void => {
  for (const slice of slices) {
    if (slice.componentGroups.length === 0) {
      throw new Error(`RouteSlice "${slice.id}" has empty componentGroups`);
    }
    for (const group of slice.componentGroups) {
      if (!Object.prototype.hasOwnProperty.call(loaders, group)) {
        throw new Error(`RouteSlice "${slice.id}" references unknown componentGroup "${group}"`);
      }
    }
  }
};
