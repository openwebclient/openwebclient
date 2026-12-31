import type { TizenAvPlayApiLike } from './types.ts';

/**
 * Wraps `avplay.prepareAsync` with an optional fast-fail timeout so dead
 * sockets on Smart TV wake do not hang indefinitely.
 */
export const prepareAvPlayWithTimeout = (avplay: TizenAvPlayApiLike, timeoutMs: number): Promise<void> =>
  new Promise<void>((resolve, reject) => {
    let settled = false;
    const timer = timeoutMs > 0
      ? setTimeout(() => {
          if (settled) return;
          settled = true;
          reject(new Error('Tizen AVPlay prepare timed out'));
        }, timeoutMs)
      : null;

    avplay.prepareAsync(
      () => { if (!settled) { settled = true; if (timer) clearTimeout(timer); resolve(); } },
      (err) => { if (!settled) { settled = true; if (timer) clearTimeout(timer); reject(err instanceof Error ? err : new Error(String(err))); } },
    );
  });
