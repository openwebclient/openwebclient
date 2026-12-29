import type { EventBus } from '@openwebclient/data-types/runtime';
import type { VideoElementLike } from '@openwebclient/data-types/player';

export { resetVideoElementPipeline, selectNativeVideoTextTrack } from './nativeTextTracks.ts';

/** Result returned by `attemptAutoplayWithFallback` describing playback start or policy block. */
export interface AutoplayAttemptResult {
  readonly started: boolean;
  readonly mutedFallback: boolean;
  readonly blockedReason: string | null;
}

/**
 * Attempts `video.play()` and surfaces `NotAllowedError` instead of swallowing it silently,
 * optionally retrying muted on Safari/iOS/Chromium autoplay-restricted hosts.
 */
export const attemptAutoplayWithFallback = async (
  video: VideoElementLike & { muted?: boolean },
  options: { eventBus?: EventBus | null; fallbackMutedAutoplay?: boolean } = {},
): Promise<AutoplayAttemptResult> => {
  if (typeof video.play !== 'function') {
    return { started: false, mutedFallback: false, blockedReason: null };
  }

  try {
    await video.play();
    return { started: true, mutedFallback: false, blockedReason: null };
  } catch (err: unknown) {
    const reason = err instanceof Error ? err.name || err.message : String(err);
    options.eventBus?.emit('video:autoplay-blocked', { reason });

    if (options.fallbackMutedAutoplay) {
      try {
        video.muted = true;
        await video.play();
        options.eventBus?.emit('video:autoplay-muted-fallback', { reason });
        return { started: true, mutedFallback: true, blockedReason: reason };
      } catch {
        return { started: false, mutedFallback: false, blockedReason: reason };
      }
    }

    return { started: false, mutedFallback: false, blockedReason: reason };
  }
};

/** Sliding-window cap preventing Smart TV hardware decoders from looping gap-jumps forever. */
export interface GapJumpGuard {
  allowJump(): boolean;
  reset(): void;
}

/** Creates a sliding-window guard capping MSE buffered gap jumps per window. */
export const createGapJumpGuard = (options: {
  maxJumps?: number;
  windowMs?: number;
  now?: () => number;
} = {}): GapJumpGuard => {
  const maxJumps = options.maxJumps ?? 3;
  const windowMs = options.windowMs ?? 10_000;
  const now = options.now ?? (() => Date.now());
  const timestamps: number[] = [];

  return Object.freeze({
    allowJump(): boolean {
      const t = now();
      while (timestamps.length > 0 && t - (timestamps[0] ?? 0) > windowMs) timestamps.shift();
      if (timestamps.length >= maxJumps) return false;
      timestamps.push(t);
      return true;
    },
    reset(): void {
      timestamps.length = 0;
    },
  });
};

/** Bounded stall watchdog signaling when a TV hardware decoder freezes with no progress. */
export interface StallWatchdog {
  arm(currentTimeSec: number): void;
  clear(): void;
}

/** Creates a clean timer watchdog that fires if playback remains stalled past `timeoutMs`. */
export const createStallWatchdog = (options: {
  timeoutMs?: number;
  onStallTimeout: (stalledAtSec: number) => void;
}): StallWatchdog => {
  const timeoutMs = options.timeoutMs ?? 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const clear = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  return Object.freeze({
    arm(currentTimeSec: number): void {
      if (timeoutMs <= 0 || timer !== null) return;
      timer = setTimeout(() => {
        timer = null;
        options.onStallTimeout(currentTimeSec);
      }, timeoutMs);
    },
    clear,
  });
};
