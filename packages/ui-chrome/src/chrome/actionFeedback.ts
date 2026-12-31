import { SBC_DATA_ATTRS } from '@openwebclient/ui-tokens';

/** Canonical lifecycle states for `createActionFeedback` live status regions. */
export const ACTION_FEEDBACK_STATE = /*#__PURE__*/ Object.freeze({
  IDLE: 'idle',
  PENDING: 'pending',
  SETTLED: 'settled',
  ERROR: 'error',
} as const);

/** Observable lifecycle state for `ActionSnapshot`. */
export type ActionFeedbackState = (typeof ACTION_FEEDBACK_STATE)[keyof typeof ACTION_FEEDBACK_STATE];

/** Active/terminal announcement states accepted by `ActionFeedbackController.announce`. */
export type ActionSettleState = Exclude<ActionFeedbackState, typeof ACTION_FEEDBACK_STATE.IDLE>;

/** Terminal settlement states produced by `settle` or `fail`. */
export type ActionTerminalState = Exclude<ActionSettleState, typeof ACTION_FEEDBACK_STATE.PENDING>;

/** Last settled attempt metadata for a keyed async UI action. */
export interface ActionSettlement {
  readonly runCount: number;
  readonly elapsedMs: number;
  readonly text: string;
}

/** Observable action-feedback snapshot rendered in a polite `role="status"` live region. */
export interface ActionSnapshot {
  readonly busy: boolean;
  readonly busyKeys: ReadonlyArray<string>;
  readonly statusText: string;
  readonly statusState: ActionFeedbackState;
}

/** Immediate pending + persistent settled feedback controller shared by SPA action triggers. */
export interface ActionFeedbackController {
  begin(key: string, pendingMessage: string): boolean;
  settle(key: string, settledMessage: string): ActionSettlement | null;
  fail(key: string, failureMessage: string): ActionSettlement | null;
  announce(message: string, state?: ActionSettleState): void;
  isBusy(key: string): boolean;
  getSnapshot(): ActionSnapshot;
}

/** Structural status region subset updated by `createActionFeedback`. */
export interface ActionStatusElementLike {
  textContent: string | null;
  setAttribute?(name: string, value: string): void;
}

/** Injectable clock and polite status element used by `createActionFeedback`. */
export interface ActionFeedbackOptions {
  readonly now?: () => number;
  readonly statusEl?: ActionStatusElementLike | null;
}

/** Formats a local `HH:MM:SS` stamp used in settled action status lines. */
export const formatClockTime = (timestampMs: number): string => {
  const date = new Date(timestampMs);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

/** Formats the persistent settled/error status line with timestamp, run count, and elapsed ms. */
export const formatSettledStatus = (
  message: string,
  timestampMs: number,
  runCount: number,
  elapsedMs: number,
): string => {
  return `${message} · ${formatClockTime(timestampMs)} · run #${runCount} · ${Math.max(0, Math.round(elapsedMs))}ms`;
};

/** Yields one frame/tick so pending busy state paints before heavy async or synchronous work begins. */
export const yieldToNextPaint = (): Promise<void> => {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
      return;
    }
    setTimeout(resolve, 0);
  });
};

/** Creates a keyed action-feedback controller driving an optional polite status element. */
export const createActionFeedback = ({
  now = () => Date.now(),
  statusEl = null,
}: ActionFeedbackOptions = {}): ActionFeedbackController => {
  const active = new Map<string, number>();
  const runCounts = new Map<string, number>();
  let statusText = '';
  let statusState: ActionSnapshot['statusState'] = 'idle';

  const applyStatus = (state: ActionSnapshot['statusState']): void => {
    statusState = state;
    if (!statusEl) return;

    statusEl.textContent = statusText;
    if (typeof statusEl.setAttribute === 'function') {
      statusEl.setAttribute('aria-busy', active.size > 0 ? 'true' : 'false');
      statusEl.setAttribute(SBC_DATA_ATTRS.STATE, statusState);
    }
  };

  const finish = (key: string, message: string, state: ActionTerminalState): ActionSettlement | null => {
    const startedAt = active.get(key);
    if (startedAt === undefined) return null;

    active.delete(key);
    const finishedAt = now();
    const runCount = (runCounts.get(key) ?? 0) + 1;
    runCounts.set(key, runCount);

    const elapsedMs = Math.max(0, finishedAt - startedAt);
    const text = formatSettledStatus(message, finishedAt, runCount, elapsedMs);
    statusText = text;
    applyStatus(state);
    return { runCount, elapsedMs, text };
  };

  return {
    begin(key, pendingMessage) {
      if (active.has(key)) return false;

      active.set(key, now());
      statusText = pendingMessage;
      applyStatus('pending');
      return true;
    },
    settle: (key, settledMessage) => finish(key, settledMessage, 'settled'),
    fail: (key, failureMessage) => finish(key, failureMessage, 'error'),
    announce(message, state = 'settled') {
      statusText = message;
      applyStatus(state);
    },
    isBusy: (key) => active.has(key),
    getSnapshot: () => Object.freeze({
      busy: active.size > 0,
      busyKeys: [...active.keys()],
      statusText,
      statusState,
    }),
  };
};
