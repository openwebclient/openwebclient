import { createJsonHttpClient } from './httpClient.ts';
import { extractErrorStatus, isTerminalAuthFailure } from './httpErrors.ts';
import type { FetchLike } from './httpAttempt.ts';

/** Default fast-fail reachability probe timeout in milliseconds (`< 1.5s` boot budget). */
export const DEFAULT_PROBE_TIMEOUT_MS = 1500;

/** Options for `probeServerReachability`. */
export interface ReachabilityProbeOptions {
  readonly origin: string;
  readonly pathname?: string;
  readonly fetchImpl?: FetchLike | null;
  readonly timeoutMs?: number;
  readonly headers?: Record<string, string>;
  readonly signal?: AbortSignal;
}

/** Deterministic fast-fail reachability probe result (`maxRetries: 0`). */
export type ReachabilityProbeResult =
  | {
      readonly reachable: true;
      readonly status: number;
      readonly elapsedMs: number;
    }
  | {
      readonly reachable: false;
      readonly status: number;
      readonly errorCode: 'ERR-NET-001' | 'ERR-NET-002' | 'ERR-AUTH-001';
      readonly retryable: boolean;
      readonly elapsedMs: number;
    };

/**
 * Executes a single-attempt (`maxRetries: 0`) fast-fail reachability probe bounded to `1500ms`
 * by default so disconnected servers never stall application boot.
 */
export const probeServerReachability = async (
  options: ReachabilityProbeOptions,
): Promise<ReachabilityProbeResult> => {
  const startedAt = Date.now();
  const timeoutMs = Math.max(1, options.timeoutMs ?? DEFAULT_PROBE_TIMEOUT_MS);
  const probeClient = createJsonHttpClient({
    origin: options.origin,
    fetchImpl: options.fetchImpl ?? null,
    errorPrefix: 'PROBE',
    timeoutMs,
    maxRetries: 0,
    ...(options.headers ? { getHeaders: () => options.headers ?? {} } : {}),
  });

  try {
    await probeClient('GET', options.pathname ?? '/System/Info/Public', {
      auth: false,
      timeoutMs,
      ...(options.signal ? { signal: options.signal } : {}),
    });
    return Object.freeze({
      reachable: true,
      status: 200,
      elapsedMs: Date.now() - startedAt,
    });
  } catch (err: unknown) {
    const status = extractErrorStatus(err) ?? 0;
    const errorCode: 'ERR-NET-001' | 'ERR-NET-002' | 'ERR-AUTH-001' = isTerminalAuthFailure(err)
      ? 'ERR-AUTH-001'
      : status === 408
        ? 'ERR-NET-002'
        : 'ERR-NET-001';

    return Object.freeze({
      reachable: false,
      status,
      errorCode,
      retryable: errorCode !== 'ERR-AUTH-001',
      elapsedMs: Date.now() - startedAt,
    });
  }
};
