/** Canonical closed-world account session states for UI projection and auth gating. */
export const ACCOUNT_SESSION_KIND = /*#__PURE__*/ Object.freeze({
  ANONYMOUS: 'anonymous',
  AUTHENTICATED: 'authenticated',
  EXPIRED: 'expired',
} as const);

/** Union of all canonical `AccountSessionKind` values. */
export type AccountSessionKind = (typeof ACCOUNT_SESSION_KIND)[keyof typeof ACCOUNT_SESSION_KIND];

/** Ordered canonical account session kinds for runtime guards and validation. */
export const ACCOUNT_SESSION_KINDS: readonly AccountSessionKind[] = /*#__PURE__*/ Object.freeze(
  Object.values(ACCOUNT_SESSION_KIND),
);

const ACCOUNT_SESSION_KIND_SET: ReadonlySet<string> = new Set<string>(ACCOUNT_SESSION_KINDS);

/** Runtime type guard checking whether an unknown value is a canonical `AccountSessionKind`. */
export const isAccountSessionKind = (value: unknown): value is AccountSessionKind =>
  typeof value === 'string' && ACCOUNT_SESSION_KIND_SET.has(value);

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
export const ACCOUNT_ACTION_KINDS: readonly AccountActionKind[] = /*#__PURE__*/ Object.freeze(
  Object.values(ACCOUNT_ACTION_KIND),
);

const ACCOUNT_ACTION_KIND_SET: ReadonlySet<string> = new Set<string>(ACCOUNT_ACTION_KINDS);

/** Runtime type guard checking whether an unknown value is a canonical `AccountActionKind`. */
export const isAccountActionKind = (value: unknown): value is AccountActionKind =>
  typeof value === 'string' && ACCOUNT_ACTION_KIND_SET.has(value);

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
export const AUTH_FLOW_STEP_STATUSES: readonly AuthFlowStepStatus[] = /*#__PURE__*/ Object.freeze(
  Object.values(AUTH_FLOW_STEP_STATUS),
);

const AUTH_FLOW_STEP_STATUS_SET: ReadonlySet<string> = new Set<string>(AUTH_FLOW_STEP_STATUSES);

/** Runtime type guard checking whether an unknown value is a canonical `AuthFlowStepStatus`. */
export const isAuthFlowStepStatus = (value: unknown): value is AuthFlowStepStatus =>
  typeof value === 'string' && AUTH_FLOW_STEP_STATUS_SET.has(value);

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
export const AUTH_FLOW_FIELD_TYPES: readonly AuthFlowFieldType[] = /*#__PURE__*/ Object.freeze(
  Object.values(AUTH_FLOW_FIELD_TYPE),
);

const AUTH_FLOW_FIELD_TYPE_SET: ReadonlySet<string> = new Set<string>(AUTH_FLOW_FIELD_TYPES);

/** Runtime type guard checking whether an unknown value is a canonical `AuthFlowFieldType`. */
export const isAuthFlowFieldType = (value: unknown): value is AuthFlowFieldType =>
  typeof value === 'string' && AUTH_FLOW_FIELD_TYPE_SET.has(value);

/** Canonical closed-world interaction modes for the `<sbc-side-nav>` profile shortcut. */
export const SIDE_NAV_PROFILE_MODE = /*#__PURE__*/ Object.freeze({
  NAVIGATE: 'navigate',
  MENU: 'menu',
} as const);

/** Union of all canonical `SideNavProfileMode` values. */
export type SideNavProfileMode = (typeof SIDE_NAV_PROFILE_MODE)[keyof typeof SIDE_NAV_PROFILE_MODE];

/** Ordered canonical side-nav profile modes for runtime guards and validation. */
export const SIDE_NAV_PROFILE_MODES: readonly SideNavProfileMode[] = /*#__PURE__*/ Object.freeze(
  Object.values(SIDE_NAV_PROFILE_MODE),
);

const SIDE_NAV_PROFILE_MODE_SET: ReadonlySet<string> = new Set<string>(SIDE_NAV_PROFILE_MODES);

/** Runtime type guard checking whether an unknown value is a canonical `SideNavProfileMode`. */
export const isSideNavProfileMode = (value: unknown): value is SideNavProfileMode =>
  typeof value === 'string' && SIDE_NAV_PROFILE_MODE_SET.has(value);
