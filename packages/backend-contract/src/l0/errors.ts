import { extractErrorStatus } from '@openwebclient/primitives/http';

/** Canonical L0 normalized error codes shared across adapters and middleware. */
export type L0ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'UPSTREAM_ERROR'
  | 'UNAVAILABLE'
  | 'CAPABILITY_UNSUPPORTED'
  | 'CONTRACT_VIOLATION'
  | 'INTERNAL_ERROR'
  | (string & {});

/** Serializable fields carried by every `ContractError`. */
export interface ContractErrorOptions {
  readonly code: L0ErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly providerId: string;
  readonly correlationId: string;
  readonly message: string;
  readonly cause?: unknown;
}

/** Normalized L0 contract error preserving provider, correlation ID, HTTP status, and retryability. */
export class ContractError extends Error {
  readonly code: L0ErrorCode;
  readonly status: number;
  readonly retryable: boolean;
  readonly providerId: string;
  readonly correlationId: string;
  override readonly cause?: unknown;

  constructor(options: ContractErrorOptions) {
    super(options.message);
    this.name = 'ContractError';
    this.code = options.code;
    this.status = options.status;

    this.retryable = options.retryable;
    this.providerId = options.providerId;
    this.correlationId = options.correlationId;
    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }

  /** Serializes error metadata safely without exposing raw stack traces or secret causes. */
  toJSON(): Omit<ContractErrorOptions, 'cause'> {
    return {
      code: this.code,
      status: this.status,
      retryable: this.retryable,
      providerId: this.providerId,
      correlationId: this.correlationId,
      message: this.message,
    };
  }
}

const inferCodeFromStatus = (status: number): L0ErrorCode => {
  if (status === 400 || status === 422) return 'BAD_REQUEST';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';

  if (status === 408 || status === 504) return 'TIMEOUT';
  if (status === 409) return 'CONFLICT';
  if (status === 429) return 'RATE_LIMITED';
  if (status === 503) return 'UNAVAILABLE';

  return status >= 500 ? 'UPSTREAM_ERROR' : 'INTERNAL_ERROR';
};

const isRetryableStatus = (status: number): boolean => {
  return status === 408 || status === 429 || status >= 500;
};

/** Runtime type guard for `ContractError` instances or structural equivalents. */
export const isContractError = (value: unknown): value is ContractError => {
  if (value instanceof ContractError) return true;
  if (!value || typeof value !== 'object') return false;
  return (
    Reflect.get(value, 'name') === 'ContractError' &&
    typeof Reflect.get(value, 'code') === 'string' &&
    typeof Reflect.get(value, 'status') === 'number' &&
    typeof Reflect.get(value, 'retryable') === 'boolean' &&
    typeof Reflect.get(value, 'providerId') === 'string' &&
    typeof Reflect.get(value, 'correlationId') === 'string' &&
    typeof Reflect.get(value, 'message') === 'string'
  );
};

/** Normalizes any unknown error, `HttpApiError`, or `ContractError` into a canonical `ContractError`. */
export const normalizeContractError = (
  error: unknown,
  context: {
    readonly providerId: string;
    readonly correlationId?: string;
    readonly defaultStatus?: number;
  },
): ContractError => {
  if (error instanceof ContractError) return error;

  const correlationId = context.correlationId ?? 'corr-unassigned';
  const status = extractErrorStatus(error) ?? context.defaultStatus ?? 500;
  const rawCode = error && typeof error === 'object' ? Reflect.get(error, 'code') : undefined;
  const rawRetryable = error && typeof error === 'object' ? Reflect.get(error, 'retryable') : undefined;
  const rawMessage = error instanceof Error
    ? error.message
    : error && typeof error === 'object' && typeof Reflect.get(error, 'message') === 'string'
      ? String(Reflect.get(error, 'message'))
      : typeof error === 'string'
        ? error
        : 'Unknown backend contract error';

  return new ContractError({
    code: typeof rawCode === 'string' && rawCode ? rawCode : inferCodeFromStatus(status),
    status,
    retryable: typeof rawRetryable === 'boolean' ? rawRetryable : isRetryableStatus(status),
    providerId: context.providerId,
    correlationId,
    message: rawMessage,
    ...(error !== undefined ? { cause: error } : {}),
  });
};
