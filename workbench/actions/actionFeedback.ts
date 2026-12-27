/** Sources that can initiate workbench playback so each control can show its own busy state. */
export type PlayItemSource = 'hero' | 'details' | 'details-episode' | 'live-tv' | 'player' | 'tour';

/** Sources that can request an in-memory offline download. */
export type DownloadItemSource = 'details' | 'player';

/** Last settled attempt metadata for an action key. */
export interface WorkbenchActionSettlement {
  readonly runCount: number;
  readonly elapsedMs: number;
  readonly text: string;
}

/** Observable action-feedback snapshot rendered in the workbench polite status region. */
export interface WorkbenchActionSnapshot {
  readonly busy: boolean;
  readonly busyKeys: ReadonlyArray<string>;
  readonly statusText: string;
  readonly statusState: 'idle' | 'pending' | 'settled' | 'error';
}

/** Immediate pending + persistent settled feedback controller shared by workbench actions. */
export interface WorkbenchActionFeedback {
  begin(key: string, pendingMessage: string): boolean;
  settle(key: string, settledMessage: string): WorkbenchActionSettlement | null;
  fail(key: string, failureMessage: string): WorkbenchActionSettlement | null;
  announce(message: string, state?: 'pending' | 'settled' | 'error'): void;
  isBusy(key: string): boolean;
  getSnapshot(): WorkbenchActionSnapshot;
}

/** Injectable clock and polite status element used by the feedback controller. */
export interface WorkbenchActionFeedbackOptions {
  readonly now?: () => number;
  readonly statusEl?: HTMLElement | null;
}

/** Formats a local `HH:MM:SS` stamp used in settled action status lines. */
export function formatClockTime(timestampMs: number): string {
  const date = new Date(timestampMs);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Formats the persistent settled/error line with last-run time, run count, and elapsed ms. */
export function formatSettledStatus(
  message: string,
  timestampMs: number,
  runCount: number,
  elapsedMs: number,
): string {
  return `${message} · ${formatClockTime(timestampMs)} · run #${runCount} · ${Math.max(0, Math.round(elapsedMs))}ms`;
}

/** Yields once so a pending busy state can paint before synchronous or async work starts. */
export function yieldToNextPaint(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
      return;
    }
    setTimeout(resolve, 0);
  });
}

/** Creates a keyed action-feedback controller that drives an optional polite status element. */
export function createWorkbenchActionFeedback({
  now = () => Date.now(),
  statusEl = null,
}: WorkbenchActionFeedbackOptions = {}): WorkbenchActionFeedback {
  const active = new Map<string, number>();
  const runCounts = new Map<string, number>();
  let statusText = '';
  let statusState: WorkbenchActionSnapshot['statusState'] = 'idle';

  const applyStatus = (state: WorkbenchActionSnapshot['statusState']): void => {
    statusState = state;
    if (!statusEl) return;

    statusEl.textContent = statusText;
    if (typeof statusEl.setAttribute === 'function') {
      statusEl.setAttribute('aria-busy', active.size > 0 ? 'true' : 'false');
      statusEl.setAttribute('data-state', statusState);
    }
  };

  const finish = (
    key: string,
    message: string,
    state: 'settled' | 'error',
  ): WorkbenchActionSettlement | null => {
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
    settle(key, settledMessage) {
      return finish(key, settledMessage, 'settled');
    },
    fail(key, failureMessage) {
      return finish(key, failureMessage, 'error');
    },
    announce(message, state = 'settled') {
      statusText = message;
      applyStatus(state);
    },
    isBusy(key) {
      return active.has(key);
    },
    getSnapshot() {
      return {
        busy: active.size > 0,
        busyKeys: [...active.keys()],
        statusText,
        statusState,
      };
    },
  };
}
