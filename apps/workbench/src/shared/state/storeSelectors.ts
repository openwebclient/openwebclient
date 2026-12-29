import {
  selectNotifications,
  selectPlayerState,
  selectPlayerStatus,
  selectSettings,
  selectStoreSnapshot,
  selectWatchlist as selectSharedWatchlist,
} from '@openwebclient/app-kit/shell';
import type { ClientState, GuidedTourSnapshot, PlaybackEngine, ReactiveStore, SbcGuidedTour } from '#src/index.js';
import type { WorkbenchSampleItem } from '../types/index.ts';

export {
  selectNotifications,
  selectPlayerState,
  selectPlayerStatus,
  selectSettings,
  selectStoreSnapshot,
};

/** Reads the user's saved watchlist items through the reactive store selector boundary. */
export const selectWatchlist = (store: ReactiveStore<ClientState>): ReadonlyArray<WorkbenchSampleItem> =>
  selectSharedWatchlist<WorkbenchSampleItem>(store);

/** Reads the next-up queue item from playback state through the selector boundary. */
export const selectPlayerUpNext = (player: PlaybackEngine): WorkbenchSampleItem | null => {
  const raw: unknown = player.getState().upNextItem;
  if (!raw || typeof raw !== 'object' || !('id' in raw) || !('streamUrl' in raw)) return null;
  const holder: object = { item: raw };
  return Reflect.get(holder, 'item');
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
