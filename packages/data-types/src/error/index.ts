export { ERROR_REGISTRY, lookupErrorRegistryEntry, toUserSafeError, type ToUserSafeErrorInput } from './catalog.ts';
export {
  ERROR_DOMAIN, ERROR_DOMAINS, ERROR_RECOVERY_ACTION, ERROR_RECOVERY_ACTIONS, ERROR_SEVERITIES, ERROR_SEVERITY,
  isErrorDomain, isErrorRecoveryAction, isErrorSeverity,
  type ErrorDomain, type ErrorRecoveryAction, type ErrorSeverity,
} from './enums.ts';
export type {
  ErrorRegistryEntry, ErrorTaxonomyCode, ErrorTelemetryEvent, ErrorTelemetryPort, OpenClientErrorCode, UserSafeError,
} from './types.ts';
