/** Canonical error domains for `ERR-<DOMAIN>-<NNN>` and `BEX-*` taxonomy codes. */
export type ErrorDomain = 'NET' | 'AUTH' | 'DRM' | 'PLAY' | 'SUB' | 'ROUTE' | 'SRV' | 'BEX';

/** Severity level attached to normalized errors and telemetry signals. */
export type ErrorSeverity = 'info' | 'warn' | 'error' | 'fatal';

/** Supported user recovery actions rendered by `<sbc-error-screen>` and handled by view controllers. */
export type ErrorRecoveryAction = 'retry' | 'reconnect' | 'reauth' | 'home' | 'copy-code' | 'dismiss';

/** Exhaustive Layer 0 error taxonomy code union (`ERR-*` technical faults + `BEX-*` policy gates). */
export type ErrorTaxonomyCode =
  | 'ERR-NET-001'
  | 'ERR-NET-002'
  | 'ERR-NET-003'
  | 'ERR-AUTH-001'
  | 'ERR-AUTH-002'
  | 'ERR-AUTH-003'
  | 'ERR-DRM-001'
  | 'ERR-DRM-002'
  | 'ERR-DRM-003'
  | 'ERR-PLAY-001'
  | 'ERR-PLAY-002'
  | 'ERR-PLAY-003'
  | 'ERR-SUB-001'
  | 'ERR-SUB-002'
  | 'ERR-ROUTE-404'
  | 'ERR-ROUTE-400'
  | 'ERR-SRV-500'
  | 'ERR-SRV-503'
  | 'BEX-MATURED-CONTENT'
  | 'BEX-PREMIUM-REQUIRED'
  | 'BEX-PREMIUM-DUB-REQUIRED'
  | 'BEX-GEO-LOCATION'
  | 'BEX-COMING-SOON-CONTENT'
  | 'BEX-UNAVAILABLE-CONTENT'
  | 'BEX-STREAM-LIMIT-REACHED'
  | 'BEX-OFFLINE-UNAVAILABLE';

/** Canonical OpenClient error taxonomy code union. */
export type OpenClientErrorCode = ErrorTaxonomyCode;

/** Static specification record in `ERROR_REGISTRY` for one taxonomy code. */
export interface ErrorRegistryEntry {
  readonly code: ErrorTaxonomyCode;
  readonly domain: ErrorDomain;
  readonly category: string;
  readonly severity: ErrorSeverity;
  readonly title: string;
  readonly userMessage: string;
  readonly retryable: boolean;
  readonly isBusinessRestriction: boolean;
  readonly alertOps: boolean;
  readonly defaultActions: ReadonlyArray<ErrorRecoveryAction>;
}

/** PII-scrubbed, user-safe error payload safe to display in UI and pass across boundaries. */
export interface UserSafeError {
  readonly code: string;
  readonly category: string;
  readonly severity: ErrorSeverity;
  readonly title: string;
  readonly message: string;
  readonly correlationId: string;
  readonly retryable: boolean;
  readonly isBusinessRestriction: boolean;
  readonly actions: ReadonlyArray<ErrorRecoveryAction>;
  readonly timestamp: number;
}

/** Telemetry event payload emitted via `ErrorTelemetryPort` with 1:1 `correlationId` parity. */
export interface ErrorTelemetryEvent {
  readonly correlationId: string;
  readonly errorCode: string;
  readonly category: string;
  readonly severity: ErrorSeverity;
  readonly routePath: string;
  readonly isBusinessRestriction: boolean;
  readonly recoverable: boolean;
  readonly timestamp: number;
  readonly attrs?: Readonly<Record<string, string | number | boolean>>;
}

/** Layer 0 port contract for emitting scrubbed, correlated error telemetry events. */
export interface ErrorTelemetryPort {
  emitError(event: ErrorTelemetryEvent): void | Promise<void>;
}
