import type { HttpRequestOptions, JsonHttpRequest } from '@openwebclient/data-types/backend';
import {
  buildRequestUrl,
  executeHttpAttempt,
  isAbortError,
  type CreateJsonHttpClientOptions,
  type FetchLike,
  type HttpResponseLike,
} from './httpAttempt.ts';
import { HttpApiError } from './httpErrors.ts';
import {
  RETRYABLE_HTTP_STATUSES,
  computeBackoffDelayMs,
  defaultSleep,
} from '@openwebclient/primitives/http';

export {
  HttpApiError,
  extractErrorStatus,
  fetchTextWithTimeout,
  isTerminalAuthFailure,
  type FetchTextOptions,
  type HttpApiErrorOptions,
} from './httpErrors.ts';
export type { CreateJsonHttpClientOptions, FetchLike, HttpResponseLike };

function emptyJsonPayload<T>(): T {
  // HTTP 204 and non-JSON responses resolve to null for generic JsonHttpRequest<T> callers.
  return JSON.parse('null');
}

/**
 * Resilient JSON HTTP client for DI backend adapters (RFC-003 §2.6).
 * Provides single-flight 401 token refresh, AbortSignal/timeout bounds,
 * domain-distinguishable `HttpApiError` with preserved `cause`, and full-jitter backoff.
 */
export function createJsonHttpClient({
  origin,
  fetchImpl,
  errorPrefix = 'HTTP',
  getHeaders = () => ({}),
  onUnauthorized = null,
  timeoutMs = 15000,
  maxRetries = 2,
  baseDelayMs = 200,
  maxDelayMs = 4000,
  sleepImpl = defaultSleep,
  rng = Math.random,
}: CreateJsonHttpClientOptions = {}): JsonHttpRequest {
  const normalizedOrigin = String(origin || '').replace(/\/+$/, '');
  let inflightRefresh: Promise<boolean> | null = null;

  async function runSingleFlightRefresh(): Promise<boolean> {
    if (!onUnauthorized) return false;
    if (!inflightRefresh) {
      inflightRefresh = Promise.resolve()
        .then(() => onUnauthorized())
        .catch(() => false)
        .finally(() => {
          inflightRefresh = null;
        });
    }
    return inflightRefresh;
  }

  return async function request<T = Record<string, unknown>>(
    method: string,
    pathname: string,
    { body, query, auth = true, signal, timeoutMs: reqTimeoutMs }: HttpRequestOptions = {},
  ): Promise<T> {
    if (typeof fetchImpl !== 'function') {
      throw new HttpApiError(`${errorPrefix} adapter requires a fetch implementation.`, {
        status: 0,
        code: `${errorPrefix}_NO_FETCH`,
        domain: errorPrefix,
        retryable: false,
      });
    }

    const url = buildRequestUrl(normalizedOrigin, pathname, query);
    const effectiveTimeoutMs = reqTimeoutMs ?? timeoutMs;
    let didRefresh = false;

    for (let attempt = 0; ; attempt += 1) {
      const headers: Record<string, string> = {
        accept: 'application/json',
        ...getHeaders({ auth }),
      };
      if (body !== undefined) headers['content-type'] = 'application/json';

      let res: HttpResponseLike;
      try {
        res = await executeHttpAttempt(fetchImpl, url, method, headers, body, signal, effectiveTimeoutMs);
      } catch (networkErr: unknown) {
        if (signal?.aborted || isAbortError(networkErr)) {
          throw new HttpApiError(`${errorPrefix} API ${method} ${pathname} aborted`, {
            status: 408,
            code: `${errorPrefix}_ABORTED`,
            domain: errorPrefix,
            retryable: false,
            cause: networkErr,
          });
        }
        if (attempt < maxRetries) {
          await sleepImpl(computeBackoffDelayMs(attempt, { baseDelayMs, maxDelayMs, rng }));
          continue;
        }
        throw new HttpApiError(`${errorPrefix} API ${method} ${pathname} network failure`, {
          status: 0,
          code: `${errorPrefix}_NETWORK_ERROR`,
          domain: errorPrefix,
          retryable: true,
          cause: networkErr,
        });
      }

      if (res.status === 401 && auth && onUnauthorized && !didRefresh) {
        didRefresh = true;
        if (await runSingleFlightRefresh()) continue;
      }

      if (!res.ok) {
        const retryable = RETRYABLE_HTTP_STATUSES.has(res.status);
        if (retryable && attempt < maxRetries) {
          const retryAfterHeader = res.headers?.get?.('retry-after') ?? null;
          await sleepImpl(computeBackoffDelayMs(attempt, { baseDelayMs, maxDelayMs, retryAfterHeader, rng }));
          continue;
        }
        throw new HttpApiError(`${errorPrefix} API ${method} ${pathname} failed (${res.status})`, {
          status: res.status,
          code: `${errorPrefix}_HTTP_${res.status}`,
          domain: errorPrefix,
          retryable,
        });
      }

      if (res.status === 204) return emptyJsonPayload<T>();
      const contentType = res.headers?.get?.('content-type') || '';
      if (contentType && !contentType.includes('json')) return emptyJsonPayload<T>();
      return (await res.json()) as T;
    }
  };
}
