/** Reads Chromium `performance.memory.usedJSHeapSize` in MiB without unsafe casts. */
export const readJsHeapUsedMb = (): number | null => {
  if (typeof performance === 'undefined' || !('memory' in performance)) return null;
  const mem = performance.memory;
  if (!mem || typeof mem !== 'object' || !('usedJSHeapSize' in mem)) return null;
  const bytes = mem.usedJSHeapSize;
  return typeof bytes === 'number' && Number.isFinite(bytes)
    ? Math.round((bytes / 1_048_576) * 10) / 10
    : null;
};

/** Computes deterministic per-session sampling decision against a [0, 1] rate. */
export const computeSessionSampled = (sessionId: string, sampleRate: number): boolean => {
  if (sampleRate >= 1) return true;
  if (sampleRate <= 0) return false;
  let hash = 0;
  for (let i = 0; i < sessionId.length; i += 1) {
    hash = (hash * 31 + sessionId.charCodeAt(i)) >>> 0;
  }
  return (hash % 1000) / 1000 < sampleRate;
};

/** Resolves the default `navigator.sendBeacon` adapter when running in a browser runtime. */
export const resolveDefaultBeacon = (
  override?: (url: string, data: string) => boolean,
): ((url: string, data: string) => boolean) | null => {
  if (override) return override;
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    return (u: string, d: string) => navigator.sendBeacon(u, new Blob([d], { type: 'text/plain;charset=UTF-8' }));
  }
  return null;
};

/** Attaches pagehide, visibilitychange, error, and unhandledrejection browser listeners. */
export const attachOpsBrowserListeners = (
  onFlushBeacon: () => void,
  onRuntimeError: (message: string) => void,
): () => void => {
  if (typeof window === 'undefined') return () => {};

  const onVisibility = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') onFlushBeacon();
  };
  const onError = (ev: ErrorEvent): void => onRuntimeError(ev.message || 'window_error');
  const onRejection = (ev: PromiseRejectionEvent): void => {
    const msg = ev.reason instanceof Error ? ev.reason.message : String(ev.reason ?? 'unhandled_rejection');
    onRuntimeError(msg);
  };

  window.addEventListener('pagehide', onFlushBeacon);
  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);

  return () => {
    window.removeEventListener('pagehide', onFlushBeacon);
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onRejection);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
  };
};
