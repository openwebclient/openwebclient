import type { HttpRequestOptions } from '@openwebclient/data-types/backend';
import type { FetchLike, HttpResponseLike } from '@openwebclient/data-types/runtime';

export type { FetchLike, HttpResponseLike };

/** Configuration for `createJsonHttpClient` including origin, headers, 401 refresh, timeout, and retry backoff. */
export interface CreateJsonHttpClientOptions {
  origin?: string;
  fetchImpl?: FetchLike | null;
  errorPrefix?: string;
  getHeaders?: (opts: { auth: boolean }) => Record<string, string>;
  onUnauthorized?: (() => Promise<boolean>) | null;
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
  rng?: () => number;
}

/** Checks whether an error value represents an aborted request. */
export const isAbortError = (error: unknown): boolean => {
  return error instanceof Error && error.name === 'AbortError';
};

/** Builds a normalized URL with non-empty query parameters appended. */
export const buildRequestUrl = (
  normalizedOrigin: string,
  pathname: string,
  query?: HttpRequestOptions['query'],
): string => {
  const url = new URL(`${normalizedOrigin}${pathname}`);
  if (!query) return url.toString();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
};

/** Executes a single HTTP attempt with AbortSignal propagation and bounded timeout. */
export const executeHttpAttempt = async (
  fetchImpl: FetchLike,
  url: string,
  method: string,
  headers: Record<string, string>,
  body: unknown,
  signal: AbortSignal | undefined,
  effectiveTimeoutMs: number,
): Promise<HttpResponseLike> => {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const onExternalAbort = () => controller?.abort();
  if (signal && controller) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer =
    controller && effectiveTimeoutMs > 0
      ? setTimeout(() => controller.abort(), effectiveTimeoutMs)
      : null;

  try {
    return await fetchImpl(url, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...(controller ? { signal: controller.signal } : {}),
    });
  } finally {
    if (timer !== null) clearTimeout(timer);
    if (signal && controller) signal.removeEventListener('abort', onExternalAbort);
  }
};
