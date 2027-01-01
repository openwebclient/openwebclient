import { APP_KIT_ERROR_CODE, AppKitError } from '../errors/index.ts';
import { ALL_ROUTE_SLICES } from './slices.ts';
import type {
  AppNavCapabilityFlags,
  AppNavItem,
  AppRouteMeta,
  AppViewId,
  BuildAppNavItemsOptions,
  RouteSlice,
} from './types.ts';
import { APP_VIEW_ID } from './viewIds.ts';

/** Ordered canonical view IDs eligible for `<sbc-side-nav>` primary navigation. */
export const PRIMARY_NAV_VIEW_IDS = /*#__PURE__*/ Object.freeze([
  APP_VIEW_ID.HOME,
  APP_VIEW_ID.BROWSE,
  APP_VIEW_ID.LIBRARIES,
  APP_VIEW_ID.LIVE_TV,
  APP_VIEW_ID.COMICS,
  APP_VIEW_ID.WATCHLIST,
  APP_VIEW_ID.OPEN_MEDIA,
  APP_VIEW_ID.PLAYER,
  APP_VIEW_ID.SEARCH,
  APP_VIEW_ID.SETTINGS,
  APP_VIEW_ID.SERVERS,
  APP_VIEW_ID.AUTH,
  APP_VIEW_ID.PLANS,
  APP_VIEW_ID.ADMIN,
] as const);

/** Union of canonical primary navigation view identifiers. */
export type PrimaryNavViewId = (typeof PRIMARY_NAV_VIEW_IDS)[number];

const PRIMARY_NAV_VIEW_ID_SET: ReadonlySet<string> = new Set<string>(PRIMARY_NAV_VIEW_IDS);

/** Runtime type guard checking whether a value is a `PrimaryNavViewId`. */
export const isPrimaryNavViewId = (value: unknown): value is PrimaryNavViewId =>
  typeof value === 'string' && PRIMARY_NAV_VIEW_ID_SET.has(value);

const ROUTE_SLICE_BY_ID: ReadonlyMap<AppViewId, RouteSlice<AppViewId>> = new Map(
  ALL_ROUTE_SLICES.map((slice) => [slice.id, slice]),
);

const PRIMARY_NAV_VISIBILITY: Readonly<
  Record<PrimaryNavViewId, (opts: BuildAppNavItemsOptions, caps: AppNavCapabilityFlags) => boolean>
> = Object.freeze({
  [APP_VIEW_ID.HOME]: () => true,
  [APP_VIEW_ID.BROWSE]: () => true,
  [APP_VIEW_ID.LIBRARIES]: (opts, caps) => Boolean(opts.includeLibraries && caps.multiLibrary),
  [APP_VIEW_ID.LIVE_TV]: (opts, caps) => opts.includeLiveTv ?? caps.liveTvEpg ?? true,
  [APP_VIEW_ID.COMICS]: (opts) => opts.includeComics ?? true,
  [APP_VIEW_ID.WATCHLIST]: () => true,
  [APP_VIEW_ID.OPEN_MEDIA]: () => true,
  [APP_VIEW_ID.PLAYER]: (opts) => opts.includePlayer ?? false,
  [APP_VIEW_ID.SEARCH]: () => true,
  [APP_VIEW_ID.SETTINGS]: () => true,
  [APP_VIEW_ID.SERVERS]: (opts) => opts.includeServers ?? false,
  [APP_VIEW_ID.AUTH]: (opts) => opts.includeAuth ?? false,
  [APP_VIEW_ID.PLANS]: (opts, caps) => Boolean(opts.includeAdminOrPlans && !caps.serverAdmin),
  [APP_VIEW_ID.ADMIN]: (opts, caps) => Boolean(opts.includeAdminOrPlans && caps.serverAdmin),
});

const getPrimaryNavSlice = (viewId: PrimaryNavViewId): RouteSlice<AppViewId> => {
  const slice = ROUTE_SLICE_BY_ID.get(viewId);
  if (!slice) {
    throw new AppKitError(
      APP_KIT_ERROR_CODE.UNKNOWN_ROUTE_VIEW,
      `Primary nav view "${viewId}" is missing from ALL_ROUTE_SLICES`,
    );
  }
  return slice;
};

/** Builds capability-driven primary navigation items for `<sbc-side-nav>`. */
export const buildAppNavItems = (options: BuildAppNavItemsOptions = {}): AppNavItem[] => {
  const caps = options.capabilities ?? {};
  const base: AppNavItem[] = [];

  for (const viewId of PRIMARY_NAV_VIEW_IDS) {
    if (!PRIMARY_NAV_VISIBILITY[viewId](options, caps)) continue;
    const slice = getPrimaryNavSlice(viewId);
    base.push({
      path: slice.paths[0],
      label: options.labels?.[viewId] ?? slice.label,
    });
  }

  return options.extraItems?.length ? [...base, ...options.extraItems] : base;
};

/** Fail-fast boot/test assertion verifying every nav item's `path` exists in `routes`. */
export const assertNavItemsCoveredByRoutes = (
  navItems: ReadonlyArray<AppNavItem>,
  routes: ReadonlyArray<AppRouteMeta>,
): void => {
  const routePaths = new Set(routes.map((r) => r.path));
  for (const item of navItems) {
    if (!routePaths.has(item.path)) {
      throw new AppKitError(
        APP_KIT_ERROR_CODE.UNCOVERED_NAV_ITEM,
        `Nav item "${item.label}" (${item.path}) is not covered by any route in routes`,
      );
    }
  }
};
