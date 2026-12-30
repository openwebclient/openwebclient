import {
  selectNotifications,
  selectPlayerState,
  selectPlayerStatus,
  selectSettings,
  selectStoreSnapshot,
  selectWatchlist as selectSharedWatchlist,
} from '@openwebclient/app-kit/shell/selectors';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { GuidedTourSnapshot, SbcGuidedTour } from '@openwebclient/ui-chrome';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { WorkbenchSampleItem } from '../types/index.ts';

export {
  selectNotifications,
  selectPlayerState,
  selectPlayerStatus,
  selectSettings,
  selectStoreSnapshot,
};

/** Reads the user's saved watchlist items through the reactive store selector boundary. */
export const selectWatchlist: (store: ReactiveStore<ClientState>) => ReadonlyArray<WorkbenchSampleItem> =
  selectSharedWatchlist;

const isWorkbenchSampleItem = (raw: unknown): raw is WorkbenchSampleItem =>
  Boolean(raw && typeof raw === 'object' && 'id' in raw && 'streamUrl' in raw);

/** Reads the next-up queue item from playback state through the selector boundary. */
export const selectPlayerUpNext = (player: PlaybackEngine): WorkbenchSampleItem | null => {
  const raw: unknown = player.getState().upNextItem;
  return isWorkbenchSampleItem(raw) ? raw : null;
};

/** Reads guided tour progress snapshot through the selector boundary. */
export const selectTourSnapshot = (tourEl: SbcGuidedTour | null, totalFallback: number): GuidedTourSnapshot => {
  return tourEl
    ? tourEl.getState()
    : Object.freeze({
        dismissed: false,
        completedSteps: Object.freeze([]),
        completedCount: 0,
        totalCount: totalFallback,
        allDone: false,
      });
};
