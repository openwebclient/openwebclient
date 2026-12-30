/** Default fast-fail boot reachability timeout in milliseconds. */
export const DEFAULT_BOOT_PROBE_TIMEOUT_MS = 1500;

/** Structural probe result accepted by `probeBootReachability`. */
export interface BootProbeResultLike {
  readonly reachable: boolean;
  readonly errorCode?: 'ERR-NET-001' | 'ERR-NET-002' | 'ERR-AUTH-001';
}

/** Options for `probeBootReachability`. */
export interface BootReachabilityOptions {
  readonly probe: (signal?: AbortSignal) => Promise<BootProbeResultLike | boolean>;
  readonly timeoutMs?: number;
}

/** Normalized non-blocking boot reachability outcome. */
export interface BootReachabilityOutcome {
  readonly reachable: boolean;
  readonly errorCode?: 'ERR-NET-001' | 'ERR-NET-002' | 'ERR-AUTH-001';
  readonly elapsedMs: number;
}

/**
 * Non-blocking boot reachability guard that resolves within `timeoutMs` (`1500ms` default)
 * so disconnected media servers never stall initial shell mount.
 */
export const probeBootReachability = async ({
  probe,
  timeoutMs = DEFAULT_BOOT_PROBE_TIMEOUT_MS,
}: BootReachabilityOptions): Promise<BootReachabilityOutcome> => {
  const startedAt = Date.now();
  const effectiveTimeout = Math.max(1, timeoutMs);
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const timeoutPromise = new Promise<BootReachabilityOutcome>((resolve) => {
    timer = setTimeout(() => {
      controller?.abort();
      resolve(Object.freeze({ reachable: false, errorCode: 'ERR-NET-002', elapsedMs: Date.now() - startedAt }));
    }, effectiveTimeout);
  });

  const probePromise = Promise.resolve()
    .then(() => probe(controller?.signal))
    .then((result): BootReachabilityOutcome => {
      const elapsedMs = Date.now() - startedAt;
      if (typeof result === 'boolean') {
        return Object.freeze(result ? { reachable: true, elapsedMs } : { reachable: false, errorCode: 'ERR-NET-001', elapsedMs });
      }
      return Object.freeze(
        result.reachable
          ? { reachable: true, elapsedMs }
          : { reachable: false, errorCode: result.errorCode ?? 'ERR-NET-001', elapsedMs },
      );
    })
    .catch((): BootReachabilityOutcome =>
      Object.freeze({ reachable: false, errorCode: 'ERR-NET-001', elapsedMs: Date.now() - startedAt }),
    );

  try {
    return await Promise.race([probePromise, timeoutPromise]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
};
