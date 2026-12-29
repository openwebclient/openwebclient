import type { AppRouteMeta, CoreAppViewId } from './types.ts';

/** Canonical core Home route entry used as the default unmatched fallback. */
export const CORE_HOME_ROUTE: AppRouteMeta<CoreAppViewId> = Object.freeze({
  path: '/',
  view: 'home',
  label: 'Home',
});

/** Canonical core application route table shared across OpenClient apps. */
export const CORE_APP_ROUTES: ReadonlyArray<AppRouteMeta<CoreAppViewId>> = Object.freeze([
  CORE_HOME_ROUTE,
  Object.freeze({ path: '/browse', view: 'browse', label: 'Browse' }),
  Object.freeze({ path: '/library/:category', view: 'library', label: 'Library' }),
  Object.freeze({ path: '/details/:id', view: 'details', label: 'Details' }),
  Object.freeze({ path: '/player', view: 'player', label: 'Video Player' }),
  Object.freeze({ path: '/player/:id', view: 'player', label: 'Video Player' }),
  Object.freeze({ path: '/watch/:id', view: 'player', label: 'Video Player' }),
  Object.freeze({ path: '/live-tv', view: 'live-tv', label: 'Live TV' }),
  Object.freeze({ path: '/comics', view: 'comics', label: 'Comics & Manga' }),
  Object.freeze({ path: '/reader', view: 'reader', label: 'Reader' }),
  Object.freeze({ path: '/reader/:id', view: 'reader', label: 'Reader' }),
  Object.freeze({ path: '/watchlist', view: 'watchlist', label: 'My List' }),
  Object.freeze({ path: '/open-media', view: 'open-media', label: 'Open Media' }),
  Object.freeze({ path: '/search', view: 'search', label: 'Search' }),
  Object.freeze({ path: '/profiles', view: 'profiles', label: 'Profiles' }),
  Object.freeze({ path: '/settings', view: 'settings', label: 'Settings' }),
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
