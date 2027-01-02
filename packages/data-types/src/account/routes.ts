/** Canonical Layer-0 route paths for auth, profile, compliance gates, and error screens. */
export const CORE_GATE_ROUTE_PATH = /*#__PURE__*/ Object.freeze({
  AUTH: '/auth',
  PROFILES: '/profiles',
  FORCE_UPDATE: '/force-update',
  SESSION_EXPIRED: '/session-expired',
  TOS: '/tos',
  ONBOARDING: '/onboarding',
  ERROR: '/error',
} as const);

/** Union of all canonical Layer-0 gate/core route paths. */
export type CoreGateRoutePath = (typeof CORE_GATE_ROUTE_PATH)[keyof typeof CORE_GATE_ROUTE_PATH];

const CORE_GATE_ROUTE_PATH_SET: ReadonlySet<string> = new Set<string>(
  Object.values(CORE_GATE_ROUTE_PATH),
);

/** Runtime type guard checking whether a value is a canonical `CoreGateRoutePath`. */
export const isCoreGateRoutePath = (value: unknown): value is CoreGateRoutePath =>
  typeof value === 'string' && CORE_GATE_ROUTE_PATH_SET.has(value);
