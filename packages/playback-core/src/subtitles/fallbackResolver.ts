import type {
  SubtitleDiagnosticState,
  SubtitleFallbackResolution,
  SubtitleFallbackResolverPort,
  SubtitleRecoveryAction,
  SubtitleTrackDeliveryDescriptor,
} from '@openwebclient/data-types/media';
import { fetchTextWithTimeout } from '@openwebclient/primitives/http';

/** Fetcher callback compatible with `fetchTextWithTimeout`. */
export type SubtitleTextFetcher = (
  url: string,
  options: { timeoutMs?: number; signal?: AbortSignal },
) => Promise<string | null>;

/** Options for bounded subtitle resolution across ordered `fallbackUrls`. */
export interface FetchSubtitleFallbackOptions {
  readonly fallbackUrls: ReadonlyArray<string>;
  readonly requiresServerBurnIn?: boolean;
  readonly timeoutMs?: number;
  readonly maxRetriesPerUrl?: number;
  readonly signal?: AbortSignal;
  readonly fetcher?: SubtitleTextFetcher;
}

/** Extended fallback resolution carrying `usedFallback` for caller diagnostics. */
export interface FetchSubtitleFallbackResult extends SubtitleFallbackResolution {
  readonly usedFallback: boolean;
}

const fail = (
  state: SubtitleDiagnosticState,
  action: SubtitleRecoveryAction,
  attemptedUrls: ReadonlyArray<string>,
  failureReason: string,
): FetchSubtitleFallbackResult =>
  Object.freeze({
    state,
    action,
    resolvedUrl: null,
    attemptedUrls: Object.freeze([...attemptedUrls]),
    failureReason,
    payload: null,
    usedFallback: attemptedUrls.length > 1,
  });

/** Resolves subtitle text across ordered `fallbackUrls` with bounded timeout and retry. */
export const fetchSubtitleWithFallback = async (
  options: FetchSubtitleFallbackOptions,
): Promise<FetchSubtitleFallbackResult> => {
  if (options.requiresServerBurnIn) return fail('bitmap-burnin-required', 'transcode-burn-in', [], 'Bitmap burn-in required');
  const urls = options.fallbackUrls.map((u) => u.trim()).filter(Boolean);
  if (urls.length === 0) return fail('extraction-failed', 'retry', [], 'No subtitle URLs');

  const timeoutMs = typeof options.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : 8000;
  const maxRetries = typeof options.maxRetriesPerUrl === 'number' && options.maxRetriesPerUrl > 0 ? Math.floor(options.maxRetriesPerUrl) : 0;
  const fetcher = options.fetcher ?? fetchTextWithTimeout;
  const attempted: string[] = [];
  let lastErr = 'All fallback URLs failed';

  for (let i = 0; i < urls.length; i += 1) {
    const url = urls[i];
    if (!url) continue;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      if (options.signal?.aborted) return fail('extraction-failed', 'retry', attempted, 'Aborted');
      if (attempt === 0) attempted.push(url);
      try {
        const text = await fetcher(url, { timeoutMs, ...(options.signal ? { signal: options.signal } : {}) });
        if (typeof text === 'string' && text.trim().length > 0) {
          return Object.freeze({
            state: i > 0 ? 'fallback-active' : 'ok',
            action: null,
            resolvedUrl: url,
            attemptedUrls: Object.freeze(attempted),
            failureReason: null,
            payload: text,
            usedFallback: i > 0,
          });
        }
        lastErr = `Empty response from ${url}`;
      } catch (err: unknown) {
        lastErr = err instanceof Error ? err.message : String(err);
      }
    }
  }
  return fail('extraction-failed', 'retry', attempted, lastErr);
};

/** Creates a `SubtitleFallbackResolverPort` backed by `fetchSubtitleWithFallback`. */
export const createSubtitleFallbackResolver = (
  defaults: { readonly timeoutMs?: number; readonly maxRetriesPerUrl?: number; readonly fetcher?: SubtitleTextFetcher } = {},
): SubtitleFallbackResolverPort => ({
  resolveSubtitleTrack: (descriptor: SubtitleTrackDeliveryDescriptor, signal?: AbortSignal) =>
    fetchSubtitleWithFallback({
      fallbackUrls: descriptor.fallbackUrls,
      requiresServerBurnIn: descriptor.requiresServerBurnIn,
      ...defaults,
      ...(signal ? { signal } : {}),
    }),
});
