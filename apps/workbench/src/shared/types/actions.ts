/** Sources that can initiate workbench playback so each control can show its own busy state. */
export type PlayItemSource = 'hero' | 'details' | 'details-episode' | 'live-tv' | 'player' | 'tour';

/** Sources that can request an in-memory offline download. */
export type DownloadItemSource = 'details' | 'player';

export type {
  ActionFeedbackController,
  ActionFeedbackOptions,
  ActionSettlement,
  ActionSnapshot,
} from '@openwebclient/ui-chrome/action-feedback';
export type { PlayerActionDetail } from '@openwebclient/app-kit/player';
