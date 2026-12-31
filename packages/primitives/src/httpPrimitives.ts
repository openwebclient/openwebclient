export const RETRYABLE_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

/** Tuning parameters (in milliseconds) and RNG hook for full-jitter exponential retry backoff. */
export interface BackoffOptions {
  baseDelayMs?: number;
  maxDelayMs?: number;
  retryAfterHeader?: string | null;
  rng?: () => number;
}

/** Parses an HTTP `Retry-After` header (delta seconds or HTTP date) into wait milliseconds. */
export const parseRetryAfterMs = (headerValue: string | null | undefined): number | null => {
  if (!headerValue) return null;

  const trimmed = headerValue.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }

  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }

  return null;
};

/** Full-jitter exponential backoff honoring HTTP `Retry-After` when provided. */
export const computeBackoffDelayMs = (
  attempt: number,
  {
    baseDelayMs = 200,
    maxDelayMs = 4000,
    retryAfterHeader = null,
    rng = Math.random,
  }: BackoffOptions = {},
): number => {
  const retryAfter = parseRetryAfterMs(retryAfterHeader);
  if (retryAfter !== null) {
    return Math.min(maxDelayMs, Math.max(0, retryAfter));
  }
  const cap = Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, attempt));
  return Math.round(cap * Math.max(0, Math.min(1, rng())));
};

/** Promise-based delay helper shared by retry loops and QoE beacons. */
export const defaultSleep = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/** Options for bounded-timeout UTF-8 text fetching in UI components and loaders. */
export interface FetchTextOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  cache?: RequestCache;
  fetchImpl?: (
    url: string,
    init?: { signal?: AbortSignal; cache?: RequestCache },
  ) => Promise<{ ok: boolean; text(): Promise<string> }>;
}

/** Fetches a UTF-8 text resource (manifest, VTT/ASS subtitle, `.m3u`) with explicit timeout/abort bounds. */
export const fetchTextWithTimeout = async (
  url: string,
  {
    timeoutMs = 8000,
    signal,
    cache,
    fetchImpl = typeof fetch === 'function' ? (u, init) => fetch(u, init) : undefined,
  }: FetchTextOptions = {},
): Promise<string | null> => {
  if (!url || typeof fetchImpl !== 'function') return null;

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const onExternalAbort = () => controller?.abort();
  if (signal && controller) {
    if (signal.aborted) return null;
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const init: { signal?: AbortSignal; cache?: RequestCache } | undefined =
      controller || cache !== undefined
        ? {
            ...(controller ? { signal: controller.signal } : {}),
            ...(cache !== undefined ? { cache } : {}),
          }
        : undefined;
    const res = await fetchImpl(url, init);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    if (timer !== null) clearTimeout(timer);
    if (signal && controller) signal.removeEventListener('abort', onExternalAbort);
  }
};

/** Extracts an HTTP status code from either the root error object or its nested `cause`. */
export const extractErrorStatus = (error: unknown): number | null => {
  if (!error || typeof error !== 'object') return null;

  const status = Reflect.get(error, 'status');
  if (typeof status === 'number' && Number.isFinite(status)) {
    return status;
  }

  const cause = Reflect.get(error, 'cause');
  if (cause && typeof cause === 'object') {
    const causeStatus = Reflect.get(cause, 'status');
    if (typeof causeStatus === 'number' && Number.isFinite(causeStatus)) {
      return causeStatus;
    }
  }

  return null;
};
