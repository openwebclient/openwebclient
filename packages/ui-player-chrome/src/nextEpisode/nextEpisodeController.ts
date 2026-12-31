import { emitComponentEvent } from '@openwebclient/ui-kit/dom-utils';
import { PLAYER_CHROME_EVENT } from '../playerChromeProtocol.ts';
import {
  createInitialNextEpisodeState, DEFAULT_THRESHOLD_SEC, DEFAULT_TICK_MS,
  DEFAULT_TIMERS, nonNegFinite, resolveRemainingSeconds,
} from './nextEpisodeTiming.ts';
import type {
  NextEpisodeController, NextEpisodeControllerOptions, NextEpisodeItem, NextEpisodePlaybackSnapshot, NextEpisodeState,
} from './types.ts';

/** Creates a next-episode countdown controller synced with injected `autoplayNext` preferences. */
export const createNextEpisodeController = (options: NextEpisodeControllerOptions = {}): NextEpisodeController => {
  const baseThreshold = nonNegFinite(options.thresholdSec, DEFAULT_THRESHOLD_SEC);
  const tickMs = Math.max(10, nonNegFinite(options.tickIntervalMs, DEFAULT_TICK_MS));
  const timers = options.timers ?? DEFAULT_TIMERS;
  const readAutoplay = options.getAutoplayNext ?? (() => true);
  let localAutoplay = readAutoplay();

  let destroyed = false, isLive = false, inAdBreak = false, latched = false;
  let stopTimer: (() => void) | null = null;
  let state = createInitialNextEpisodeState(localAutoplay, options.initialItem ?? null);

  const clearCountdown = (): void => { const stop = stopTimer; stopTimer = null; stop?.(); };
  const threshold = (): number => nonNegFinite(state.item?.startAtRemainingSec, baseThreshold);
  const isBlocked = (): boolean => destroyed || isLive || inAdBreak || !state.item || state.cancelled || state.emittedPlayNext;

  const setState = (patch: Partial<NextEpisodeState>): void => {
    state = Object.freeze({ ...state, ...patch });
    options.onStateChange?.(state);
  };

  const startCountdown = (): void => {
    if (!stopTimer && state.autoplayNext && !isBlocked()) stopTimer = timers.startInterval(() => { tick(); }, tickMs);
  };

  const hideUnblocked = (): NextEpisodeState => {
    clearCountdown();
    if (state.visible || state.countdownSec !== 0) setState({ visible: false, countdownSec: 0 });
    return state;
  };

  const showWithSeconds = (sec: number): NextEpisodeState => {
    const countdownSec = state.autoplayNext ? Math.max(0, Math.ceil(sec)) : 0;
    if (state.autoplayNext && countdownSec <= 0) { playNext(); return state; }
    setState({ visible: true, countdownSec });
    if (state.autoplayNext) startCountdown();
    return state;
  };

  const syncAutoplay = (enabled: boolean): void => {
    if (destroyed || state.autoplayNext === enabled) return;
    if (!state.visible || isBlocked()) { setState({ autoplayNext: enabled }); return; }

    if (enabled) {
      setState({ autoplayNext: true, countdownSec: state.countdownSec > 0 ? state.countdownSec : Math.max(1, Math.ceil(threshold())) });
      startCountdown();
      return;
    }

    clearCountdown();
    setState({ autoplayNext: false, countdownSec: 0 });
  };
  const unsubscribePrefs = options.subscribeAutoplayNext?.((enabled) => syncAutoplay(enabled)) ?? (() => {});

  const tick = (): NextEpisodeState => {
    if (!state.visible || !state.autoplayNext || isBlocked()) { clearCountdown(); return state; }
    const nextSec = Math.max(0, state.countdownSec - 1);
    if (nextSec <= 0) { playNext(); return state; }
    setState({ countdownSec: nextSec });
    return state;
  };

  const playNext = (): boolean => {
    if (destroyed || !state.item || state.emittedPlayNext) return false;
    clearCountdown();
    latched = false;

    const target = state.item;
    setState({ visible: false, countdownSec: 0, emittedPlayNext: true });
    options.onPlayNext?.(target);
    emitComponentEvent(options.eventTarget, PLAYER_CHROME_EVENT.PLAY_NEXT, { item: target });
    return true;
  };

  const trigger = (): NextEpisodeState => {
    if (isBlocked()) return state;
    latched = true;
    return state.visible ? (startCountdown(), state) : showWithSeconds(threshold());
  };

  const updatePlayback = (snapshot: NextEpisodePlaybackSnapshot): NextEpisodeState => {
    if (destroyed) return state;
    if (snapshot.isLive !== undefined) isLive = Boolean(snapshot.isLive);
    if (snapshot.inAdBreak !== undefined) inAdBreak = Boolean(snapshot.inAdBreak);
    if (isBlocked()) return hideUnblocked();

    if (snapshot.ended) return trigger();
    const rem = resolveRemainingSeconds(snapshot);
    if (rem <= threshold()) return state.visible ? (startCountdown(), state) : showWithSeconds(rem);
    return latched ? state : hideUnblocked();
  };

  const cancel = (): void => {
    if (destroyed) return;
    clearCountdown();
    latched = false;
    if (!state.cancelled || state.visible || state.countdownSec !== 0) setState({ visible: false, cancelled: true, countdownSec: 0 });
    options.onCancel?.(state.item);
  };

  const replay = (): void => {
    if (destroyed) return;
    clearCountdown();
    latched = false;
    setState({ visible: false, cancelled: false, countdownSec: 0, emittedPlayNext: false });
    options.onReplay?.();
  };

  const setAutoplayNext = (enabled: boolean): boolean => {
    if (destroyed) return state.autoplayNext;
    const next = Boolean(enabled);
    localAutoplay = options.setAutoplayNext ? options.setAutoplayNext(next) : next;
    syncAutoplay(localAutoplay);
    return localAutoplay;
  };

  const resetForItem = (item: NextEpisodeItem | null): NextEpisodeState => {
    if (destroyed) return state;
    clearCountdown();
    latched = false;
    isLive = false;
    inAdBreak = false;

    setState({ visible: false, cancelled: false, countdownSec: 0, emittedPlayNext: false, autoplayNext: options.getAutoplayNext ? options.getAutoplayNext() : localAutoplay, item });
    return state;
  };

  const destroy = (): void => {
    if (destroyed) return;
    destroyed = true;
    clearCountdown();
    unsubscribePrefs();
    latched = false;
    setState({ visible: false, cancelled: false, countdownSec: 0, emittedPlayNext: false, item: null });
  };

  return { getState: () => state, updatePlayback, trigger, tick, playNext, cancel, replay, setAutoplayNext, resetForItem, destroy };
};
