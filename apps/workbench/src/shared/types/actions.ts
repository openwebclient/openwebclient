/** Sources that can initiate workbench playback so each control can show its own busy state. */
export type PlayItemSource = 'hero' | 'details' | 'details-episode' | 'live-tv' | 'player' | 'tour';

export type { WorkbenchPlayerActionDetail } from './player.ts';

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
