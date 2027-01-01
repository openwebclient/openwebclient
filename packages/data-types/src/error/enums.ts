import { createEnumGuard, freezeEnumValues } from '../enumGuard.ts';

/** Canonical error domains for `ERR-<DOMAIN>-<NNN>` and `BEX-*` taxonomy codes. */
export const ERROR_DOMAIN = /*#__PURE__*/ Object.freeze({
  NET: 'NET',
  AUTH: 'AUTH',
  DRM: 'DRM',
  PLAY: 'PLAY',
  SUB: 'SUB',
  ROUTE: 'ROUTE',
  SRV: 'SRV',
  BEX: 'BEX',
} as const);

/** Canonical error domains for `ERR-<DOMAIN>-<NNN>` and `BEX-*` taxonomy codes. */
export type ErrorDomain = (typeof ERROR_DOMAIN)[keyof typeof ERROR_DOMAIN];

/** Ordered canonical error domains. */
export const ERROR_DOMAINS: readonly ErrorDomain[] = freezeEnumValues(ERROR_DOMAIN);

/** Runtime type guard verifying whether a value is a canonical `ErrorDomain`. */
export const isErrorDomain = createEnumGuard(ERROR_DOMAINS);

/** Canonical severity levels attached to normalized errors and telemetry signals. */
export const ERROR_SEVERITY = /*#__PURE__*/ Object.freeze({
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
  FATAL: 'fatal',
} as const);

/** Severity level attached to normalized errors and telemetry signals. */
export type ErrorSeverity = (typeof ERROR_SEVERITY)[keyof typeof ERROR_SEVERITY];

/** Ordered canonical error severity levels. */
export const ERROR_SEVERITIES: readonly ErrorSeverity[] = freezeEnumValues(ERROR_SEVERITY);

/** Runtime type guard verifying whether a value is a canonical `ErrorSeverity`. */
export const isErrorSeverity = createEnumGuard(ERROR_SEVERITIES);

/** Canonical user recovery actions rendered by `<sbc-error-screen>`. */
export const ERROR_RECOVERY_ACTION = /*#__PURE__*/ Object.freeze({
  RETRY: 'retry',
  RECONNECT: 'reconnect',
  REAUTH: 'reauth',
  HOME: 'home',
  COPY_CODE: 'copy-code',
  DISMISS: 'dismiss',
} as const);

/** Supported user recovery actions rendered by `<sbc-error-screen>` and handled by view controllers. */
export type ErrorRecoveryAction =
  (typeof ERROR_RECOVERY_ACTION)[keyof typeof ERROR_RECOVERY_ACTION];

/** Ordered canonical error recovery actions. */
export const ERROR_RECOVERY_ACTIONS: readonly ErrorRecoveryAction[] = freezeEnumValues(
  ERROR_RECOVERY_ACTION,
);

/** Runtime type guard verifying whether a value is a canonical `ErrorRecoveryAction`. */
export const isErrorRecoveryAction = createEnumGuard(ERROR_RECOVERY_ACTIONS);
