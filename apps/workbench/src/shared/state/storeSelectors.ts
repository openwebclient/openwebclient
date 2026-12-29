import type { ClientState, GuidedTourSnapshot, PlaybackEngine, PlaybackState, ReactiveStore, SbcGuidedTour } from '#src/index.js';
import type { WorkbenchSampleItem } from '../types/index.ts';

/** Reads the user's saved watchlist items through the reactive store selector boundary. */
export const selectWatchlist = (store: ReactiveStore<ClientState>): ReadonlyArray<WorkbenchSampleItem> => {
  const raw: unknown = store.getState().watchlist;
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is WorkbenchSampleItem => Boolean(item && typeof item === 'object' && 'id' in item));
};

/** Reads user settings through the reactive store selector boundary. */
export const selectSettings = (store: ReactiveStore<ClientState>): ClientState['settings'] => {
  return store.getState().settings;
};

/** Reads active notifications through the reactive store selector boundary. */
export const selectNotifications = (store: ReactiveStore<ClientState>): ClientState['notifications'] => {
  return store.getState().notifications;
};

/** Reads the full reactive client state snapshot through the selector boundary. */
export const selectStoreSnapshot = (store: ReactiveStore<ClientState>): ClientState => {
  return store.getState();
};

/** Reads current playback state through the selector boundary. */
export const selectPlayerState = (player: PlaybackEngine): PlaybackState => {
  return player.getState();
};

/** Reads current playback status string through the selector boundary. */
export const selectPlayerStatus = (player: PlaybackEngine): string => {
  return player.getState().status;
};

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
