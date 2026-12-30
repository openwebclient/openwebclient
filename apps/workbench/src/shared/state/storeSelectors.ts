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

const SAMPLE_CATEGORIES = new Set([
  'anime', 'combat', 'scifi', 'noir', 'documentary', 'music', 'sports', 'live', 'comics',
]);
const SAMPLE_FORMATS = new Set(['dash', 'hls', 'direct']);

/** Runtime type guard validating all required fields of `WorkbenchSampleItem`. */
export const isWorkbenchSampleItem = (value: unknown): value is WorkbenchSampleItem => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;

  const m = new Map<string, unknown>(Object.entries(value));
  const category = m.get('category');
  const streamFormat = m.get('streamFormat');
  const year = m.get('year');
  const durationSec = m.get('durationSec');

  return (
    typeof m.get('id') === 'string' &&
    typeof m.get('title') === 'string' &&
    typeof m.get('kind') === 'string' &&
    typeof category === 'string' && SAMPLE_CATEGORIES.has(category) &&
    typeof m.get('rating') === 'string' &&
    typeof year === 'number' && Number.isFinite(year) &&
    typeof durationSec === 'number' && Number.isFinite(durationSec) &&
    typeof m.get('durationLabel') === 'string' &&
    typeof m.get('streamUrl') === 'string' &&
    typeof streamFormat === 'string' && SAMPLE_FORMATS.has(streamFormat) &&
    typeof m.get('synopsis') === 'string'
  );
};

/** Reads the user's saved watchlist items through the reactive store selector boundary. */
export const selectWatchlist: (store: ReactiveStore<ClientState>) => ReadonlyArray<WorkbenchSampleItem> =
  selectSharedWatchlist;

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
