import {
  extractErrorStatus,
  fetchTextWithTimeout,
  type FetchTextOptions,
} from '@openwebclient/primitives/http';

export {
  extractErrorStatus,
  fetchTextWithTimeout,
  type FetchTextOptions,
};

/** Structured options for constructing a domain-distinguishable `HttpApiError`. */
export interface HttpApiErrorOptions {
  status: number;
  code: string;
  domain: string;
  retryable: boolean;
  cause?: unknown;
}

/**
 * Domain-distinguishable HTTP error preserving status, machine-readable code,
 * retryability, and root `cause` (RFC-003 §2.6).
 */
export class HttpApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly domain: string;
  readonly retryable: boolean;
  override readonly cause?: unknown;

  constructor(message: string, options: HttpApiErrorOptions) {
    super(message);
    this.name = 'HttpApiError';
    this.status = options.status;
    this.code = options.code;
    this.domain = options.domain;
    this.retryable = options.retryable;

    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}

/**
 * Classifies terminal 4xx auth failures (excluding 408 timeout and 429 rate-limit)
 * so transient 5xx/429/network outages never wipe a user's session (RFC-003 §2.6).
 */
export const isTerminalAuthFailure = (error: unknown): boolean => {
  const status = extractErrorStatus(error);
  if (status === null) return false;
  return status >= 400 && status < 500 && status !== 408 && status !== 429;
};
