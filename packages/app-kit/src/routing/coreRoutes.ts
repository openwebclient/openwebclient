import { APP_ROUTE_MANIFEST } from './manifest.ts';
import type {
  AppRouteMeta,
  AppViewId,
  CoreAppViewId,
  ExtendedAppViewId,
  SharedAppViewId,
} from './types.ts';

const expandRoutes = <TView extends AppViewId>(tier: 'core' | 'extended'): ReadonlyArray<AppRouteMeta<TView>> => {
  const entries: AppRouteMeta<TView>[] = [];
  for (const desc of Object.values(APP_ROUTE_MANIFEST)) {
    if (desc.tier !== tier) continue;
    for (const path of desc.paths) {
      const holder: object = { view: desc.id };
      const view: TView = Reflect.get(holder, 'view');
      entries.push(Object.freeze({ path, view, label: desc.label }));
    }
  }
  return Object.freeze(entries);
};

/** Canonical core Home route entry used as the default unmatched fallback. */
export const CORE_HOME_ROUTE: AppRouteMeta<CoreAppViewId> = /*#__PURE__*/ Object.freeze({
  path: APP_ROUTE_MANIFEST.home.paths[0],
  view: 'home',
  label: APP_ROUTE_MANIFEST.home.label,
});

/** Canonical core application route table derived mechanically from `APP_ROUTE_MANIFEST`. */
export const CORE_APP_ROUTES: ReadonlyArray<AppRouteMeta<CoreAppViewId>> = /*#__PURE__*/ expandRoutes<CoreAppViewId>('core');

/** Extended shared application routes derived mechanically from `APP_ROUTE_MANIFEST`. */
export const EXTENDED_APP_ROUTES: ReadonlyArray<AppRouteMeta<ExtendedAppViewId>> = /*#__PURE__*/ expandRoutes<ExtendedAppViewId>('extended');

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
