import { APP_KIT_ERROR_CODE, AppKitError } from '../errors/index.ts';
import type { AppNavItem, AppRouteMeta, BuildAppNavItemsOptions } from './types.ts';

const DEFAULT_NAV_LABELS: Readonly<Record<string, string>> = Object.freeze({
  home: 'Home',
  browse: 'Browse',
  libraries: 'Libraries',
  liveTv: 'Live TV',
  comics: 'Comics & Manga',
  watchlist: 'My List',
  openMedia: 'Open Media',
  player: 'Video Player',
  search: 'Search',
  settings: 'Settings',
  servers: 'Connect Server',
  auth: 'Sign In',
  plans: 'Plans',
  admin: 'Admin',
});

/** Builds capability-driven primary navigation items for `<sbc-side-nav>`. */
export const buildAppNavItems = (options: BuildAppNavItemsOptions = {}): AppNavItem[] => {
  const caps = options.capabilities ?? {};
  const label = (key: string): string => options.labels?.[key] ?? DEFAULT_NAV_LABELS[key] ?? key;

  const entries: ReadonlyArray<readonly [boolean, string, string]> = [
    [true, '/', label('home')],
    [true, '/browse', label('browse')],
    [Boolean(options.includeLibraries && caps.multiLibrary), '/libraries', label('libraries')],
    [options.includeLiveTv ?? caps.liveTvEpg ?? true, '/live-tv', label('liveTv')],
    [options.includeComics ?? true, '/comics', label('comics')],
    [true, '/watchlist', label('watchlist')],
    [true, '/open-media', label('openMedia')],
    [options.includePlayer ?? false, '/player', label('player')],
    [true, '/search', label('search')],
    [true, '/settings', label('settings')],
    [options.includeServers ?? false, '/servers', label('servers')],
    [options.includeAuth ?? false, '/auth', label('auth')],
    [Boolean(options.includeAdminOrPlans && !caps.serverAdmin), '/plans', label('plans')],
    [Boolean(options.includeAdminOrPlans && caps.serverAdmin), '/admin', label('admin')],
  ];

  const base = entries.filter(([enabled]) => enabled).map(([, path, text]) => ({ path, label: text }));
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
