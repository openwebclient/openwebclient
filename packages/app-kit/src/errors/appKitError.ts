/** Canonical closed-world error codes for `@openwebclient/app-kit` routing and boot failures. */
export const APP_KIT_ERROR_CODE = /*#__PURE__*/ Object.freeze({
  MISSING_FALLBACK_ROUTE: 'MISSING_FALLBACK_ROUTE',
  EMPTY_COMPONENT_GROUPS: 'EMPTY_COMPONENT_GROUPS',
  UNKNOWN_COMPONENT_GROUP: 'UNKNOWN_COMPONENT_GROUP',
  UNCOVERED_NAV_ITEM: 'UNCOVERED_NAV_ITEM',
  UNKNOWN_ROUTE_VIEW: 'UNKNOWN_ROUTE_VIEW',
  BOOT_SERVICES_UNINITIALIZED: 'BOOT_SERVICES_UNINITIALIZED',
} as const);

/** Union of all canonical `@openwebclient/app-kit` error codes. */
export type AppKitErrorCode = (typeof APP_KIT_ERROR_CODE)[keyof typeof APP_KIT_ERROR_CODE];

/** Ordered canonical `@openwebclient/app-kit` error codes. */
export const APP_KIT_ERROR_CODES: readonly AppKitErrorCode[] = /*#__PURE__*/ Object.freeze(
  Object.values(APP_KIT_ERROR_CODE),
);

const APP_KIT_ERROR_CODE_SET: ReadonlySet<string> = new Set<string>(APP_KIT_ERROR_CODES);

/** Runtime type guard checking whether an unknown value is a canonical `AppKitErrorCode`. */
export const isAppKitErrorCode = (value: unknown): value is AppKitErrorCode =>
  typeof value === 'string' && APP_KIT_ERROR_CODE_SET.has(value);

/** Optional metadata accepted by `AppKitError`. */
export interface AppKitErrorOptions {
  readonly cause?: unknown;
}

/**
 * Typed `@openwebclient/app-kit` error carrying a closed-world `AppKitErrorCode`
 * and ES2017-safe `cause` preservation.
 */
export class AppKitError extends Error {
  readonly code: AppKitErrorCode;
  override readonly cause?: unknown;

  /** Constructs a typed `AppKitError` with a canonical `code`, `message`, and optional `cause`. */
  constructor(code: AppKitErrorCode, message: string, options?: AppKitErrorOptions) {
    super(message);
    this.name = 'AppKitError';
    this.code = code;
    if (options?.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}
