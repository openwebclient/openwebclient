/** Freezes and returns the ordered values of a closed-world enum object. */
export const freezeEnumValues = <T extends string>(obj: Readonly<Record<string, T>>): readonly T[] =>
  /*#__PURE__*/ Object.freeze(Object.values<T>(obj));

/** Creates a runtime `Set`-backed type guard for a closed-world string enum. */
export const createEnumGuard = <T extends string>(vals: readonly T[]): ((value: unknown) => value is T) => {
  const set = new Set<string>(vals);
  return (value: unknown): value is T => typeof value === 'string' && set.has(value);
};

/** Canonical closed-world account session states for UI projection and auth gating. */
export const ACCOUNT_SESSION_KIND = /*#__PURE__*/ Object.freeze({
  ANONYMOUS: 'anonymous',
  AUTHENTICATED: 'authenticated',
  EXPIRED: 'expired',
} as const);

/** Union of all canonical `AccountSessionKind` values. */
export type AccountSessionKind = (typeof ACCOUNT_SESSION_KIND)[keyof typeof ACCOUNT_SESSION_KIND];

/** Ordered canonical account session kinds for runtime guards and validation. */
export const ACCOUNT_SESSION_KINDS: readonly AccountSessionKind[] = freezeEnumValues(ACCOUNT_SESSION_KIND);

/** Runtime type guard checking whether an unknown value is a canonical `AccountSessionKind`. */
export const isAccountSessionKind = createEnumGuard(ACCOUNT_SESSION_KINDS);

/** Canonical closed-world actions emitted by `<sbc-account-menu>`. */
export const ACCOUNT_ACTION_KIND = /*#__PURE__*/ Object.freeze({
  SIGN_IN: 'sign-in',
  SIGN_OUT: 'sign-out',
  SWITCH_PROFILE: 'switch-profile',
  MANAGE_CONNECTION: 'manage-connection',
  NAVIGATE: 'navigate',
} as const);

/** Union of all canonical `AccountActionKind` values. */
export type AccountActionKind = (typeof ACCOUNT_ACTION_KIND)[keyof typeof ACCOUNT_ACTION_KIND];

/** Ordered canonical account action kinds for runtime guards and validation. */
export const ACCOUNT_ACTION_KINDS: readonly AccountActionKind[] = freezeEnumValues(ACCOUNT_ACTION_KIND);

/** Runtime type guard checking whether an unknown value is a canonical `AccountActionKind`. */
export const isAccountActionKind = createEnumGuard(ACCOUNT_ACTION_KINDS);

/** Canonical closed-world lifecycle statuses for each step in `<sbc-step-flow-modal>`. */
export const AUTH_FLOW_STEP_STATUS = /*#__PURE__*/ Object.freeze({
  IDLE: 'idle',
  PENDING: 'pending',
  ERROR: 'error',
  COMPLETE: 'complete',
} as const);

/** Union of all canonical `AuthFlowStepStatus` values. */
export type AuthFlowStepStatus = (typeof AUTH_FLOW_STEP_STATUS)[keyof typeof AUTH_FLOW_STEP_STATUS];

/** Ordered canonical auth flow step statuses for runtime guards and validation. */
export const AUTH_FLOW_STEP_STATUSES: readonly AuthFlowStepStatus[] = freezeEnumValues(AUTH_FLOW_STEP_STATUS);

/** Runtime type guard checking whether an unknown value is a canonical `AuthFlowStepStatus`. */
export const isAuthFlowStepStatus = createEnumGuard(AUTH_FLOW_STEP_STATUSES);

/** Canonical closed-world form field input types supported by `<sbc-step-flow-modal>`. */
export const AUTH_FLOW_FIELD_TYPE = /*#__PURE__*/ Object.freeze({
  TEXT: 'text',
  PASSWORD: 'password',
  URL: 'url',
  SELECT: 'select',
  READONLY: 'readonly',
} as const);

/** Union of all canonical `AuthFlowFieldType` values. */
export type AuthFlowFieldType = (typeof AUTH_FLOW_FIELD_TYPE)[keyof typeof AUTH_FLOW_FIELD_TYPE];

/** Ordered canonical auth flow field types for runtime guards and validation. */
export const AUTH_FLOW_FIELD_TYPES: readonly AuthFlowFieldType[] = freezeEnumValues(AUTH_FLOW_FIELD_TYPE);

/** Runtime type guard checking whether an unknown value is a canonical `AuthFlowFieldType`. */
export const isAuthFlowFieldType = createEnumGuard(AUTH_FLOW_FIELD_TYPES);

/** Canonical closed-world interaction modes for the `<sbc-side-nav>` profile shortcut. */
export const SIDE_NAV_PROFILE_MODE = /*#__PURE__*/ Object.freeze({
  NAVIGATE: 'navigate',
  MENU: 'menu',
} as const);

/** Union of all canonical `SideNavProfileMode` values. */
export type SideNavProfileMode = (typeof SIDE_NAV_PROFILE_MODE)[keyof typeof SIDE_NAV_PROFILE_MODE];

/** Ordered canonical side-nav profile modes for runtime guards and validation. */
export const SIDE_NAV_PROFILE_MODES: readonly SideNavProfileMode[] = freezeEnumValues(SIDE_NAV_PROFILE_MODE);

/** Runtime type guard checking whether an unknown value is a canonical `SideNavProfileMode`. */
export const isSideNavProfileMode = createEnumGuard(SIDE_NAV_PROFILE_MODES);

/** Canonical startup compliance gate identifiers evaluated in priority order. */
export const COMPLIANCE_GATE_KIND = /*#__PURE__*/ Object.freeze({
  FORCE_UPDATE: 'force-update',
  SESSION_EXPIRED: 'session-expired',
  TOS: 'tos',
  ONBOARDING: 'onboarding',
} as const);

/** Union of all canonical `ComplianceGateKind` values. */
export type ComplianceGateKind = (typeof COMPLIANCE_GATE_KIND)[keyof typeof COMPLIANCE_GATE_KIND];

/** Ordered canonical compliance gate kinds for runtime guards and validation. */
export const COMPLIANCE_GATE_KINDS: readonly ComplianceGateKind[] = freezeEnumValues(COMPLIANCE_GATE_KIND);

/** Runtime type guard checking whether an unknown value is a canonical `ComplianceGateKind`. */
export const isComplianceGateKind = createEnumGuard(COMPLIANCE_GATE_KINDS);
