import type { ClientRouter } from '@build-once-spa/client-router';
import { CORE_GATE_ROUTE_PATH } from '@openwebclient/data-types/account';
import { COMPLIANCE_GATE_KIND, COMPLIANCE_GATE_ROUTES } from '../complianceGate.ts';
import { CORE_EVENT_CHANNELS } from '../eventChannels.ts';
import type { EventBus } from '../types.ts';

/** Canonical startup deep-link gate identifiers in priority order. */
export const DEEP_LINK_GATE_KIND = /*#__PURE__*/ Object.freeze({
  FORCE_UPDATE: COMPLIANCE_GATE_KIND.FORCE_UPDATE,
  SESSION_EXPIRED: COMPLIANCE_GATE_KIND.SESSION_EXPIRED,
  TOS: COMPLIANCE_GATE_KIND.TOS,
  AUTH: 'auth',
  PROFILE: 'profile',
  MATURITY: 'maturity',
} as const);

export type DeepLinkGateKind = (typeof DEEP_LINK_GATE_KIND)[keyof typeof DEEP_LINK_GATE_KIND];

/** Current compliance, auth, profile, and maturity flags inspected before resuming a deep link. */
export interface DeepLinkGateStatus {
  forceUpdateRequired?: boolean;
  sessionExpired?: boolean;
  tosRequired?: boolean;
  authenticated?: boolean;
  profileSelected?: boolean;
  maturityUnlocked?: boolean;
  requiresMaturity?: boolean;
}

/** Captured deep-link destination queued until all blocking startup gates clear. */
export interface PendingDeepLink {
  targetPath: string;
  capturedAt: number;
  blockedBy: DeepLinkGateKind | null;
}

/** Stateful coordinator holding and resuming incoming deep links across startup gates. */
export interface DeepLinkCoordinator {
  capture(targetPath: string): PendingDeepLink | null;
  getPending(): PendingDeepLink | null;
  clear(): void;
  resolveNextRoute(status: DeepLinkGateStatus): {
    action: 'gate' | 'resume' | 'none';
    gate: DeepLinkGateKind | null;
    route: string | null;
  };
  applyToRouter(router: Pick<ClientRouter, 'navigate'>, status: DeepLinkGateStatus): string | null;
}

const GATE_ROUTES: Readonly<Record<DeepLinkGateKind, string>> = Object.freeze({
  [DEEP_LINK_GATE_KIND.FORCE_UPDATE]: COMPLIANCE_GATE_ROUTES[COMPLIANCE_GATE_KIND.FORCE_UPDATE],
  [DEEP_LINK_GATE_KIND.SESSION_EXPIRED]: COMPLIANCE_GATE_ROUTES[COMPLIANCE_GATE_KIND.SESSION_EXPIRED],
  [DEEP_LINK_GATE_KIND.TOS]: COMPLIANCE_GATE_ROUTES[COMPLIANCE_GATE_KIND.TOS],
  [DEEP_LINK_GATE_KIND.AUTH]: CORE_GATE_ROUTE_PATH.AUTH,
  [DEEP_LINK_GATE_KIND.PROFILE]: CORE_GATE_ROUTE_PATH.PROFILES,
  [DEEP_LINK_GATE_KIND.MATURITY]: `${CORE_GATE_ROUTE_PATH.PROFILES}?gate=maturity`,
});

const ERROR_ROUTE_PREFIX = CORE_GATE_ROUTE_PATH.ERROR;
const NON_RESUMABLE_PREFIXES = [
  GATE_ROUTES[DEEP_LINK_GATE_KIND.AUTH],
  GATE_ROUTES[DEEP_LINK_GATE_KIND.TOS],
  GATE_ROUTES[DEEP_LINK_GATE_KIND.FORCE_UPDATE],
  GATE_ROUTES[DEEP_LINK_GATE_KIND.SESSION_EXPIRED],
  ERROR_ROUTE_PREFIX,
];

const isResumablePath = (targetPath: string): boolean => {
  const normalized = targetPath.trim();
  if (!normalized || normalized === '/') return false;
  return !NON_RESUMABLE_PREFIXES.some((prefix) => normalized.startsWith(prefix));
};

const findBlockingGate = (status: DeepLinkGateStatus): DeepLinkGateKind | null => {
  if (status.forceUpdateRequired) return DEEP_LINK_GATE_KIND.FORCE_UPDATE;
  if (status.sessionExpired) return DEEP_LINK_GATE_KIND.SESSION_EXPIRED;
  if (status.tosRequired) return DEEP_LINK_GATE_KIND.TOS;

  if (status.authenticated === false) return DEEP_LINK_GATE_KIND.AUTH;
  if (status.profileSelected === false) return DEEP_LINK_GATE_KIND.PROFILE;
  if (status.requiresMaturity && !status.maturityUnlocked) return DEEP_LINK_GATE_KIND.MATURITY;

  return null;
};

/**
 * Cold-start deep-link coordinator that holds an incoming destination
 * (e.g., `/watch/ep-42?t=120`) while the user clears compliance, auth,
 * profile, or maturity gates, then resumes the exact target route.
 */
export const createDeepLinkCoordinator = (
  options: { eventBus?: EventBus | null; now?: () => number } = {},
): DeepLinkCoordinator => {
  const { eventBus = null, now = () => Date.now() } = options;
  let pending: PendingDeepLink | null = null;

  const capture = (targetPath: string): PendingDeepLink | null => {
    if (!isResumablePath(targetPath)) return null;
    pending = { targetPath, capturedAt: now(), blockedBy: null };
    eventBus?.emit(CORE_EVENT_CHANNELS.DEEPLINK_CAPTURED, { targetPath });
    return { ...pending };
  };

  const clear = (): void => {
    pending = null;
  };

  const resolveNextRoute = (status: DeepLinkGateStatus): {
    action: 'gate' | 'resume' | 'none';
    gate: DeepLinkGateKind | null;
    route: string | null;
  } => {
    const blockingGate = findBlockingGate(status);
    if (blockingGate) {
      if (pending) pending = { ...pending, blockedBy: blockingGate };
      return { action: 'gate', gate: blockingGate, route: GATE_ROUTES[blockingGate] };
    }

    if (pending) {
      const target = pending.targetPath;
      pending = null;
      eventBus?.emit(CORE_EVENT_CHANNELS.DEEPLINK_RESUMED, { targetPath: target });
      return { action: 'resume', gate: null, route: target };
    }

    return { action: 'none', gate: null, route: null };
  };

  const applyToRouter = (
    router: Pick<ClientRouter, 'navigate'>,
    status: DeepLinkGateStatus,
  ): string | null => {
    const decision = resolveNextRoute(status);
    if (decision.route) {
      router.navigate(decision.route);
    }
    return decision.route;
  };

  return Object.freeze({
    capture,
    getPending: () => (pending ? { ...pending } : null),
    clear,
    resolveNextRoute,
    applyToRouter,
  });
};
