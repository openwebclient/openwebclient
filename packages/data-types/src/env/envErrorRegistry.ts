import type { ClientEnvConfigErrorCode } from './envRuntime.ts';

/** Descriptor metadata coupled to each `ClientEnvConfigErrorCode`. */
export interface ClientEnvConfigErrorDescriptor {
  readonly code: ClientEnvConfigErrorCode;
  readonly severity: 'warn' | 'error';
  readonly retryable: boolean;
  readonly defaultMessage: string;
}

const descriptor = (
  code: ClientEnvConfigErrorCode,
  severity: ClientEnvConfigErrorDescriptor['severity'],
  retryable: boolean,
  defaultMessage: string,
): ClientEnvConfigErrorDescriptor =>
  Object.freeze({ code, severity, retryable, defaultMessage });

/** Exhaustive compile-time registry coupling every `ClientEnvConfigErrorCode` to its metadata. */
export const CLIENT_ENV_CONFIG_ERROR_REGISTRY: Readonly<
  Record<ClientEnvConfigErrorCode, ClientEnvConfigErrorDescriptor>
> = Object.freeze({
  INVALID_CLIENT_ENV: descriptor('INVALID_CLIENT_ENV', 'warn', false, 'Unrecognized client environment identifier.'),
  INVALID_BACKEND_ENV: descriptor('INVALID_BACKEND_ENV', 'error', false, 'Unrecognized backend environment identifier.'),
  MISSING_CONFIG: descriptor('MISSING_CONFIG', 'error', false, 'Missing required client or backend environment configuration.'),
  INVALID_OVERRIDE: descriptor('INVALID_OVERRIDE', 'error', false, 'Rejected invalid or unallowlisted environment override.'),
  SCHEMA_VIOLATION: descriptor('SCHEMA_VIOLATION', 'error', false, 'Environment configuration failed schema validation.'),
  SECRET_LEAK_BLOCKED: descriptor('SECRET_LEAK_BLOCKED', 'error', false, 'Blocked secret or credential material in client config.'),
  INVALID_OVERLAY_SIGNATURE: descriptor('INVALID_OVERLAY_SIGNATURE', 'error', false, 'Runtime config overlay failed signature verification.'),
  EXPIRED_OVERLAY: descriptor('EXPIRED_OVERLAY', 'error', true, 'Runtime config overlay has expired.'),
});

/** Looks up the canonical descriptor for a `ClientEnvConfigErrorCode`. */
export const getClientEnvConfigErrorDescriptor = (
  code: ClientEnvConfigErrorCode,
): ClientEnvConfigErrorDescriptor => CLIENT_ENV_CONFIG_ERROR_REGISTRY[code];
