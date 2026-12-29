import { createActionFeedback, formatClockTime, formatSettledStatus, yieldToNextPaint } from '@openwebclient/ui-chrome/action-feedback';
import type { WorkbenchActionSettlement, WorkbenchActionSnapshot } from '../types/index.ts';

export type {
  DownloadItemSource,
  PlayItemSource,
  WorkbenchActionSettlement,
  WorkbenchActionSnapshot,
} from '../types/index.ts';
export { formatClockTime, formatSettledStatus, yieldToNextPaint };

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

/** Creates a keyed action-feedback controller delegated to `@openwebclient/ui-kit`. */
export const createWorkbenchActionFeedback = (
  options: WorkbenchActionFeedbackOptions = {},
): WorkbenchActionFeedback => createActionFeedback(options);
