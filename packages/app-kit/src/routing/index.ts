export { ALL_APP_ROUTES, CORE_APP_ROUTES, CORE_HOME_ROUTE, EXTENDED_APP_ROUTES, extendAppRoutes } from './coreRoutes.ts';
export { buildAppNavItems } from './navItems.ts';
export { resolveAppRoute, resolveMatchedAppRoute, resolveNavPath } from './resolveRoute.ts';
export type {
  AppNavCapabilityFlags,
  AppNavItem,
  AppRouteMatch,
  AppRouteMeta,
  BuildAppNavItemsOptions,
  CoreAppViewId,
  ExtendedAppViewId,
  SharedAppViewId,
} from './types.ts';
