import type { NextEpisodeItem, NextEpisodePlaybackSnapshot, NextEpisodeState, NextEpisodeTimerAdapter } from './types.ts';

/** Default remaining-seconds threshold before showing the next-episode card. */
export const DEFAULT_THRESHOLD_SEC = 15;

/** Default countdown interval in milliseconds. */
export const DEFAULT_TICK_MS = 1000;

/** Default browser/Node timer adapter driving next-episode countdown ticks. */
export const DEFAULT_TIMERS: NextEpisodeTimerAdapter = {
  startInterval(callback, intervalMs) {
    const id = globalThis.setInterval(callback, intervalMs);
    return () => globalThis.clearInterval(id);
  },
};

/** Returns `value` when it is a finite non-negative number, otherwise `fallback`. */
export const nonNegFinite = (value: number | undefined, fallback: number): number => {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
};

/** Creates the initial frozen `NextEpisodeState`. */
export const createInitialNextEpisodeState = (autoplayNext: boolean, item: NextEpisodeItem | null): NextEpisodeState => {
  return Object.freeze({
    visible: false, cancelled: false, countdownSec: 0, emittedPlayNext: false, autoplayNext, item,
  });
};

/** Resolves remaining playback seconds from explicit `remainingSec` or `durationSec - positionSec`. */
export const resolveRemainingSeconds = (snapshot: NextEpisodePlaybackSnapshot): number => {
  if (typeof snapshot.remainingSec === 'number' && Number.isFinite(snapshot.remainingSec)) {
    return Math.max(0, snapshot.remainingSec);
  }

  if (
    typeof snapshot.durationSec === 'number' &&
    Number.isFinite(snapshot.durationSec) &&
    snapshot.durationSec > 0 &&
    typeof snapshot.positionSec === 'number' &&
    Number.isFinite(snapshot.positionSec)
  ) {
    return Math.max(0, snapshot.durationSec - Math.max(0, snapshot.positionSec));
  }

  return Number.POSITIVE_INFINITY;
};
