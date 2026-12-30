import { ALL_ROUTE_SLICES } from './slices.ts';
import type { AppViewId, ComponentGroupId, RouteDescriptor } from './types.ts';

const buildManifest = (): Readonly<Record<AppViewId, RouteDescriptor>> => {
  const map: Record<string, RouteDescriptor> = {};
  for (const slice of ALL_ROUTE_SLICES) map[slice.id] = slice;
  const holder: object = { map };
  return Object.freeze(Reflect.get(holder, 'map'));
};

/**
 * Compile-time-exhaustive manifest of all 39 canonical OpenClient route views.
 * @deprecated Use `compileRoutes(ALL_ROUTE_SLICES)` for 1-hop route metadata.
 */
export const APP_ROUTE_MANIFEST: Readonly<Record<AppViewId, RouteDescriptor>> = /*#__PURE__*/ buildManifest();

/** Type guard checking whether an arbitrary string is a canonical `AppViewId`. */
export const isAppViewId = (value: string | undefined): value is AppViewId =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(APP_ROUTE_MANIFEST, value);

const buildViewComponentGroups = (): Readonly<Record<AppViewId, readonly ComponentGroupId[]>> => {
  const map: Record<string, readonly ComponentGroupId[]> = {};
  for (const slice of ALL_ROUTE_SLICES) map[slice.id] = slice.componentGroups;
  const holder: object = { map };
  return Object.freeze(Reflect.get(holder, 'map'));
};

/**
 * Map from every `AppViewId` to its minimal lazy-loaded component groups.
 * @deprecated Use `matched.componentGroups` from `compileRoutes(...)` for 1-hop resolution.
 */
export const VIEW_COMPONENT_GROUPS: Readonly<Record<AppViewId, readonly ComponentGroupId[]>> = /*#__PURE__*/ buildViewComponentGroups();

/** Returns true when `view` requires the lazy playback engine (Shaka/HTML5 driver + media-core). */
export const needsPlaybackEngine = (view: string | undefined): boolean =>
  isAppViewId(view) ? APP_ROUTE_MANIFEST[view].needsPlaybackEngine : false;
