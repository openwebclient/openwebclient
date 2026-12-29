export { CORE_APP_ROUTES, CORE_HOME_ROUTE, extendAppRoutes } from './coreRoutes.ts';
export { buildAppNavItems } from './navItems.ts';
export { resolveAppRoute, resolveMatchedAppRoute, resolveNavPath } from './resolveRoute.ts';
export type {
  AppNavCapabilityFlags,
  AppNavItem,
  AppRouteMatch,
  AppRouteMeta,
  BuildAppNavItemsOptions,
  CoreAppViewId,
} from './types.ts';
