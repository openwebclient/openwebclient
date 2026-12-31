/** Canonical route tier constants. */
export const ROUTE_TIER = /*#__PURE__*/ Object.freeze({
  CORE: 'core',
  EXTENDED: 'extended',
} as const);

/** Route tier classification (`'core'` or `'extended'`). */
export type RouteTier = (typeof ROUTE_TIER)[keyof typeof ROUTE_TIER];

/** Layout variant constants applied to `<main>` for a given route view. */
export const ROUTE_LAYOUT_VARIANT = /*#__PURE__*/ Object.freeze({
  CINEMA_BLEED: 'cinema-bleed',
  CATALOG_GRID: 'catalog-grid',
  THEATER: 'theater',
  UTILITY: 'utility',
} as const);

/** Layout variant applied to `<main>` for a given route view. */
export type RouteLayoutVariant = (typeof ROUTE_LAYOUT_VARIANT)[keyof typeof ROUTE_LAYOUT_VARIANT];

/** View host lifecycle policy constants governing DOM preservation across route transitions. */
export const ROUTE_MOUNT_POLICY = /*#__PURE__*/ Object.freeze({
  REPLACE: 'replace',
  KEEP_ALIVE: 'keep-alive',
  MANAGED_SLOT: 'managed-slot',
} as const);

/** View host lifecycle policy governing DOM preservation across route transitions. */
export type RouteMountPolicy = (typeof ROUTE_MOUNT_POLICY)[keyof typeof ROUTE_MOUNT_POLICY];

/** Logical Web Component domain group constants for on-demand registration and chunk splitting. */
export const COMPONENT_GROUP_ID = /*#__PURE__*/ Object.freeze({
  SHELL: 'shell',
  DISCOVERY: 'discovery',
  PLAYER: 'player',
  ACCOUNT: 'account',
  LIVE: 'live',
  BOOKS: 'books',
  MUSIC: 'music',
  ADMIN: 'admin',
} as const);

/** Logical Web Component domain group for on-demand registration and chunk splitting. */
export type ComponentGroupId = (typeof COMPONENT_GROUP_ID)[keyof typeof COMPONENT_GROUP_ID];

const createEnumGuard = <T extends Record<string, string>>(enumObj: T) => {
  const values: ReadonlySet<string> = new Set(Object.values(enumObj));
  return (value: unknown): value is T[keyof T] =>
    typeof value === 'string' && values.has(value);
};

/** Runtime type guard for `RouteTier`. */
export const isRouteTier = /*#__PURE__*/ createEnumGuard(ROUTE_TIER);

/** Runtime type guard for `RouteLayoutVariant`. */
export const isRouteLayoutVariant = /*#__PURE__*/ createEnumGuard(ROUTE_LAYOUT_VARIANT);

/** Runtime type guard for `RouteMountPolicy`. */
export const isRouteMountPolicy = /*#__PURE__*/ createEnumGuard(ROUTE_MOUNT_POLICY);

/** Runtime type guard for `ComponentGroupId`. */
export const isComponentGroupId = /*#__PURE__*/ createEnumGuard(COMPONENT_GROUP_ID);
