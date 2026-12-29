import type { AppRouteMeta, CoreAppViewId, ExtendedAppViewId, SharedAppViewId } from './types.ts';

const toRoutes = <TView extends string>(
  entries: ReadonlyArray<readonly [path: string, view: TView, label: string]>,
): ReadonlyArray<AppRouteMeta<TView>> =>
  Object.freeze(entries.map(([path, view, label]) => Object.freeze({ path, view, label })));

/** Canonical core Home route entry used as the default unmatched fallback. */
export const CORE_HOME_ROUTE: AppRouteMeta<CoreAppViewId> = /*#__PURE__*/ Object.freeze({
  path: '/',
  view: 'home',
  label: 'Home',
});

/** Canonical core application route table shared across OpenClient apps. */
export const CORE_APP_ROUTES: ReadonlyArray<AppRouteMeta<CoreAppViewId>> = /*#__PURE__*/ Object.freeze([
  CORE_HOME_ROUTE,
  ...toRoutes<CoreAppViewId>([
    ['/browse', 'browse', 'Browse'],
    ['/library/:category', 'library', 'Library'],
    ['/details/:id', 'details', 'Details'],
    ['/player', 'player', 'Video Player'],
    ['/player/:id', 'player', 'Video Player'],
    ['/watch/:id', 'player', 'Video Player'],
    ['/live-tv', 'live-tv', 'Live TV'],
    ['/comics', 'comics', 'Comics & Manga'],
    ['/reader', 'reader', 'Reader'],
    ['/reader/:id', 'reader', 'Reader'],
    ['/watchlist', 'watchlist', 'My List'],
    ['/open-media', 'open-media', 'Open Media'],
    ['/search', 'search', 'Search'],
    ['/profiles', 'profiles', 'Profiles'],
    ['/settings', 'settings', 'Settings'],
  ]),
]);

/** Extended shared application routes for hubs, social/live, account flows, admin, and system gates. */
export const EXTENDED_APP_ROUTES: ReadonlyArray<AppRouteMeta<ExtendedAppViewId>> = /*#__PURE__*/ toRoutes<ExtendedAppViewId>([
  ['/libraries', 'libraries', 'Libraries'],
  ['/music', 'music', 'Music'],
  ['/photos', 'photos', 'Photos'],
  ['/downloads', 'downloads', 'Downloads'],
  ['/history', 'history', 'History'],
  ['/lists', 'lists', 'Custom Lists'],
  ['/calendar', 'calendar', 'Calendar'],
  ['/cast', 'cast', 'Cast'],
  ['/community/:id', 'community', 'Community'],
  ['/syncplay', 'syncplay', 'SyncPlay'],
  ['/live-countdown/:id', 'live-countdown', 'Live Countdown'],
  ['/end-slate', 'end-slate', 'Up Next'],
  ['/auth', 'auth', 'Sign In'],
  ['/profile-customize', 'profile-customize', 'Customize Profile'],
  ['/plans', 'plans', 'Plans'],
  ['/onboarding', 'onboarding', 'Onboarding'],
  ['/migration', 'migration', 'Migration'],
  ['/soft-register', 'soft-register', 'Register'],
  ['/tos', 'tos', 'Terms of Service'],
  ['/servers', 'servers', 'Servers'],
  ['/admin', 'admin', 'Admin'],
  ['/wizard', 'wizard', 'Setup Wizard'],
  ['/metadata/:id', 'metadata', 'Metadata'],
  ['/force-update', 'force-update', 'Update Required'],
  ['/session-expired', 'session-expired', 'Session Expired'],
  ['/error', 'error', 'Error'],
]);

/** Full 39-view shared route table combining `CORE_APP_ROUTES` and `EXTENDED_APP_ROUTES`. */
export const ALL_APP_ROUTES: ReadonlyArray<AppRouteMeta<SharedAppViewId>> = /*#__PURE__*/ Object.freeze([
  ...CORE_APP_ROUTES,
  ...EXTENDED_APP_ROUTES,
]);

/** Merges optional composer extension routes with `CORE_APP_ROUTES`, preserving extension overrides by path. */
export const extendAppRoutes = <TExtra extends AppRouteMeta>(
  extensionRoutes: ReadonlyArray<TExtra>,
  baseRoutes: ReadonlyArray<AppRouteMeta> = CORE_APP_ROUTES,
): ReadonlyArray<AppRouteMeta | TExtra> => {
  const overridden = new Set(extensionRoutes.map((route) => route.path));
  const core = baseRoutes.filter((route) => !overridden.has(route.path));
  return Object.freeze([...core, ...extensionRoutes]);
};
