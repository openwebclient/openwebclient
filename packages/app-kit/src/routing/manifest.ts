import { APP_KIT_ERROR_CODE, AppKitError } from '../errors/index.ts';
import { ALL_ROUTE_SLICES } from './slices.ts';
import type { ComponentGroupId, RouteSlice } from './types.ts';
import { isAppViewId } from './viewIds.ts';

export { isAppViewId };

const ROUTE_SLICE_BY_ID: ReadonlyMap<string, RouteSlice> = new Map(
  ALL_ROUTE_SLICES.map((slice) => [slice.id, slice]),
);

/** Returns true when `view` requires the lazy playback engine (Shaka/HTML5 driver + media-core). */
export const needsPlaybackEngine = (view: string | undefined): boolean =>
  isAppViewId(view) ? (ROUTE_SLICE_BY_ID.get(view)?.needsPlaybackEngine ?? false) : false;

/** Fail-fast assertion verifying every `RouteSlice.componentGroups` entry exists in `loaders`. */
export const assertRouteComponentGroupsCovered = (
  slices: ReadonlyArray<RouteSlice>,
  loaders: Readonly<Record<ComponentGroupId, unknown>>,
): void => {
  for (const slice of slices) {
    if (slice.componentGroups.length === 0) {
      throw new AppKitError(
        APP_KIT_ERROR_CODE.EMPTY_COMPONENT_GROUPS,
        `RouteSlice "${slice.id}" has empty componentGroups`,
      );
    }
    for (const group of slice.componentGroups) {
      if (!Object.prototype.hasOwnProperty.call(loaders, group)) {
        throw new AppKitError(
          APP_KIT_ERROR_CODE.UNKNOWN_COMPONENT_GROUP,
          `RouteSlice "${slice.id}" references unknown componentGroup "${group}"`,
        );
      }
    }
  }
};
