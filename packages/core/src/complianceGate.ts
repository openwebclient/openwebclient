import { compareSemver } from '@openwebclient/primitives/semver';

export { compareSemver };

export type ComplianceGateKind =
  | 'force-update'
  | 'session-expired'
  | 'tos'
  | 'onboarding';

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
      gate: 'force-update',
      route: '/force-update',
      reason: `Client ${state.currentVersion} is below minimum required ${state.minSupportedVersion}`,
    };
  }

  if (state.sessionExpired) {
    return {
      blocked: true,
      gate: 'session-expired',
      route: '/session-expired',
      reason: 'Authentication session expired and requires re-authentication',
    };
  }

  if (
    state.requiredTosVersion &&
    state.acceptedTosVersion !== state.requiredTosVersion
  ) {
    return {
      blocked: true,
      gate: 'tos',
      route: '/tos',
      reason: `Terms of Service version ${state.requiredTosVersion} requires acceptance`,
    };
  }

  if (state.onboardingEnabled && !state.onboardingCompleted) {
    return {
      blocked: true,
      gate: 'onboarding',
      route: '/onboarding',
      reason: 'First-run onboarding has not been completed',
    };
  }

  return { blocked: false, gate: null, route: null, reason: null };
};
