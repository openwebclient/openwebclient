import { CORE_GATE_ROUTE_PATH } from '@openwebclient/data-types/account';
import { compareSemver } from '@openwebclient/primitives/semver';

export { compareSemver };

/** Canonical startup compliance gate identifiers evaluated in priority order. */
export const COMPLIANCE_GATE_KIND = /*#__PURE__*/ Object.freeze({
  FORCE_UPDATE: 'force-update',
  SESSION_EXPIRED: 'session-expired',
  TOS: 'tos',
  ONBOARDING: 'onboarding',
} as const);

export type ComplianceGateKind = (typeof COMPLIANCE_GATE_KIND)[keyof typeof COMPLIANCE_GATE_KIND];

/** Canonical route paths mapped to each compliance gate. */
export const COMPLIANCE_GATE_ROUTES: Readonly<Record<ComplianceGateKind, string>> = Object.freeze({
  [COMPLIANCE_GATE_KIND.FORCE_UPDATE]: CORE_GATE_ROUTE_PATH.FORCE_UPDATE,
  [COMPLIANCE_GATE_KIND.SESSION_EXPIRED]: CORE_GATE_ROUTE_PATH.SESSION_EXPIRED,
  [COMPLIANCE_GATE_KIND.TOS]: CORE_GATE_ROUTE_PATH.TOS,
  [COMPLIANCE_GATE_KIND.ONBOARDING]: CORE_GATE_ROUTE_PATH.ONBOARDING,
});

/** Version, session, ToS, and onboarding inputs evaluated by `evaluateComplianceGate`. */
export interface ComplianceGateState {
  currentVersion: string;
  minSupportedVersion?: string;
  requiredTosVersion?: string;
  acceptedTosVersion?: string | null;
  sessionExpired?: boolean;
  onboardingCompleted?: boolean;
  onboardingEnabled?: boolean;
}

/** Priority-ordered gate verdict specifying whether app boot is blocked and which route to show. */
export interface ComplianceGateDecision {
  blocked: boolean;
  gate: ComplianceGateKind | null;
  route: string | null;
  reason: string | null;
}

/**
 * Evaluates lifecycle and legal compliance gates in strict priority order:
 * 1. Mandatory minimum-version update (`force-update`)
 * 2. Expired authentication session (`session-expired`)
 * 3. Terms-of-Service re-consent (`tos`)
 * 4. First-run onboarding (`onboarding`)
 */
export const evaluateComplianceGate = (state: ComplianceGateState): ComplianceGateDecision => {
  if (
    state.minSupportedVersion &&
    compareSemver(state.currentVersion, state.minSupportedVersion) < 0
  ) {
    return {
      blocked: true,
      gate: COMPLIANCE_GATE_KIND.FORCE_UPDATE,
      route: COMPLIANCE_GATE_ROUTES[COMPLIANCE_GATE_KIND.FORCE_UPDATE],
      reason: `Client ${state.currentVersion} is below minimum required ${state.minSupportedVersion}`,
    };
  }

  if (state.sessionExpired) {
    return {
      blocked: true,
      gate: COMPLIANCE_GATE_KIND.SESSION_EXPIRED,
      route: COMPLIANCE_GATE_ROUTES[COMPLIANCE_GATE_KIND.SESSION_EXPIRED],
      reason: 'Authentication session expired and requires re-authentication',
    };
  }

  if (
    state.requiredTosVersion &&
    state.acceptedTosVersion !== state.requiredTosVersion
  ) {
    return {
      blocked: true,
      gate: COMPLIANCE_GATE_KIND.TOS,
      route: COMPLIANCE_GATE_ROUTES[COMPLIANCE_GATE_KIND.TOS],
      reason: `Terms of Service version ${state.requiredTosVersion} requires acceptance`,
    };
  }

  if (state.onboardingEnabled && !state.onboardingCompleted) {
    return {
      blocked: true,
      gate: COMPLIANCE_GATE_KIND.ONBOARDING,
      route: COMPLIANCE_GATE_ROUTES[COMPLIANCE_GATE_KIND.ONBOARDING],
      reason: 'First-run onboarding has not been completed',
    };
  }

  return { blocked: false, gate: null, route: null, reason: null };
};
