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

/** Descriptor metadata coupled to each `AppKitErrorCode`. */
export interface AppKitErrorDescriptor {
  readonly code: AppKitErrorCode;
  readonly retryable: boolean;
  readonly defaultMessage: string;
}

const descriptor = (
  code: AppKitErrorCode,
  retryable: boolean,
  defaultMessage: string,
): AppKitErrorDescriptor => Object.freeze({ code, retryable, defaultMessage });

/** Exhaustive compile-time registry coupling every `AppKitErrorCode` to its metadata. */
export const APP_KIT_ERROR_REGISTRY: Readonly<Record<AppKitErrorCode, AppKitErrorDescriptor>> =
  Object.freeze({
    [APP_KIT_ERROR_CODE.MISSING_FALLBACK_ROUTE]: descriptor(
      APP_KIT_ERROR_CODE.MISSING_FALLBACK_ROUTE,
      false,
      'Route manifest is missing a required fallback route.',
    ),
    [APP_KIT_ERROR_CODE.EMPTY_COMPONENT_GROUPS]: descriptor(
      APP_KIT_ERROR_CODE.EMPTY_COMPONENT_GROUPS,
      false,
      'Component group registry cannot be empty.',
    ),
    [APP_KIT_ERROR_CODE.UNKNOWN_COMPONENT_GROUP]: descriptor(
      APP_KIT_ERROR_CODE.UNKNOWN_COMPONENT_GROUP,
      false,
      'Referenced component group is not registered.',
    ),
    [APP_KIT_ERROR_CODE.UNCOVERED_NAV_ITEM]: descriptor(
      APP_KIT_ERROR_CODE.UNCOVERED_NAV_ITEM,
      false,
      'Navigation item does not resolve to a registered route.',
    ),
    [APP_KIT_ERROR_CODE.UNKNOWN_ROUTE_VIEW]: descriptor(
      APP_KIT_ERROR_CODE.UNKNOWN_ROUTE_VIEW,
      false,
      'Requested route view ID is not registered.',
    ),
    [APP_KIT_ERROR_CODE.BOOT_SERVICES_UNINITIALIZED]: descriptor(
      APP_KIT_ERROR_CODE.BOOT_SERVICES_UNINITIALIZED,
      false,
      'AppKit boot services must be initialized before mounting shell views.',
    ),
  });

/** Looks up the canonical descriptor for an `AppKitErrorCode`. */
export const getAppKitErrorDescriptor = (code: AppKitErrorCode): AppKitErrorDescriptor =>
  APP_KIT_ERROR_REGISTRY[code];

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
  readonly descriptor: AppKitErrorDescriptor;
  override readonly cause?: unknown;

  /** Constructs a typed `AppKitError` with a canonical `code`, `message`, and optional `cause`. */
  constructor(code: AppKitErrorCode, message?: string, options?: AppKitErrorOptions) {
    const entry = APP_KIT_ERROR_REGISTRY[code];
    super(message || entry.defaultMessage);
    this.name = 'AppKitError';
    this.code = code;
    this.descriptor = entry;
    if (options?.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}
