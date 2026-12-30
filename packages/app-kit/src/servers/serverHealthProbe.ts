import { normalizeOrigin } from '@openwebclient/middleware/protocol';
import { isRecord, safeJsonParse } from '@openwebclient/primitives/guards';
import { mapProbeErrorToUserSafe } from './serverErrorMapper.ts';
import type { ServerProbeErrorCode, ServerProbeResult } from './types.ts';

const DEFAULT_SERVER_HEALTH_PATH = '/System/Info/Public';
const DEFAULT_PROBE_TIMEOUT_MS = 6000;
const PROBE_ERRORS = Object.freeze({
  INVALID_URL: 'INVALID_URL',
  MIXED_CONTENT: 'MIXED_CONTENT',
  CORS_OR_PNA_BLOCKED: 'CORS_OR_PNA_BLOCKED',
  TIMEOUT: 'TIMEOUT',
  HTTP_ERROR: 'HTTP_ERROR',
} as const satisfies Record<string, ServerProbeErrorCode>);

/** Minimal Fetch signature used by `probeServerHealth`. */
export type ServerHealthFetchLike = (
  url: string,
  init?: { readonly signal?: AbortSignal },
) => Promise<{ readonly ok: boolean; readonly status: number; text(): Promise<string> }>;

/** Normalizes and validates an `http://` or `https://` origin/base URL (returns `null` when invalid). */
export const normalizeServerUrl = (raw: string): string | null => {
  return normalizeOrigin(raw);
};

/** Sanitizes verbose error strings and classifies CORS/PNA/Mixed-Content browser failures cleanly. */
export const classifyServerProbeError = (
  error: unknown,
  serverUrl: string,
  pageOrigin?: string,
): { readonly errorCode: ServerProbeErrorCode; readonly message: string } => {
  const rawMsg = error instanceof Error ? error.message : String(error || 'Connection failed');
  const isMixedContent = Boolean(
    pageOrigin?.startsWith('https:')
      && serverUrl.startsWith('http:')
      && !serverUrl.includes('127.0.0.1')
      && !serverUrl.includes('localhost'),
  );
  if (isMixedContent) {
    return {
      errorCode: PROBE_ERRORS.MIXED_CONTENT,
      message: 'HTTPS pages cannot connect directly to an HTTP server without an HTTPS gateway.',
    };
  }

  if (/abort|timeout/i.test(rawMsg)) {
    return { errorCode: PROBE_ERRORS.TIMEOUT, message: `Timed out reaching ${serverUrl}.` };
  }

  if (/failed to fetch|networkerror|cors|private network/i.test(rawMsg)) {
    return {
      errorCode: PROBE_ERRORS.CORS_OR_PNA_BLOCKED,
      message: `Blocked by browser CORS or Private Network Access when connecting to ${serverUrl}.`,
    };
  }

  return { errorCode: PROBE_ERRORS.HTTP_ERROR, message: rawMsg };
};

/** Probes `/System/Info/Public` (or custom health path) with bounded timeout and redacted diagnostics. */
export const probeServerHealth = async (options: {
  readonly serverUrl: string;
  readonly path?: string;
  readonly pageOrigin?: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: ServerHealthFetchLike;
}): Promise<ServerProbeResult> => {
  const t0 = Date.now();
  const normalized = normalizeServerUrl(options.serverUrl);
  if (!normalized) {
    const msg = 'Enter a valid http:// or https:// URL.';
    const mapped = mapProbeErrorToUserSafe(PROBE_ERRORS.INVALID_URL, msg);
    return {
      ok: false,
      serverUrl: options.serverUrl,
      latencyMs: 0,
      errorCode: PROBE_ERRORS.INVALID_URL,
      taxonomyCode: mapped.code,
      userSafeError: mapped.userSafeError,
      message: msg,
    };
  }

  const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) {
    const msg = 'Fetch API unavailable.';
    const mapped = mapProbeErrorToUserSafe(PROBE_ERRORS.HTTP_ERROR, msg);
    return {
      ok: false,
      serverUrl: normalized,
      latencyMs: 0,
      errorCode: PROBE_ERRORS.HTTP_ERROR,
      taxonomyCode: mapped.code,
      userSafeError: mapped.userSafeError,
      message: msg,
    };
  }

  const healthPath = options.path ?? DEFAULT_SERVER_HEALTH_PATH;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_PROBE_TIMEOUT_MS) : null;

  try {
    const res = await fetchFn(`${normalized}${healthPath}`, controller ? { signal: controller.signal } : undefined);
    const latencyMs = Math.max(0, Date.now() - t0);
    if (!res.ok) {
      const msg = `Server responded HTTP ${res.status}.`;
      const mapped = mapProbeErrorToUserSafe(PROBE_ERRORS.HTTP_ERROR, msg);
      return {
        ok: false,
        serverUrl: normalized,
        latencyMs,
        errorCode: PROBE_ERRORS.HTTP_ERROR,
        taxonomyCode: mapped.code,
        userSafeError: mapped.userSafeError,
        message: msg,
      };
    }

    const json = safeJsonParse(await res.text());
    const serverName = isRecord(json) && typeof json['ServerName'] === 'string' ? json['ServerName'] : undefined;
    const version = isRecord(json) && typeof json['Version'] === 'string' ? json['Version'] : undefined;

    return {
      ok: true,
      serverUrl: normalized,
      latencyMs,
      ...(serverName ? { serverName } : {}),
      ...(version ? { version } : {}),
      message: serverName ? `Connected to ${serverName}${version ? ` (${version})` : ''}` : `Reachable (${latencyMs}ms)`,
    };
  } catch (err: unknown) {
    const latencyMs = Math.max(0, Date.now() - t0);
    const classified = classifyServerProbeError(err, normalized, options.pageOrigin);
    const mapped = mapProbeErrorToUserSafe(classified.errorCode, classified.message);
    return {
      ok: false,
      serverUrl: normalized,
      latencyMs,
      ...classified,
      taxonomyCode: mapped.code,
      userSafeError: mapped.userSafeError,
    };
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
};
