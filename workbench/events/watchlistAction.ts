import type { ClientState, ReactiveStore, SbcContentDetails, SbcHero } from '#src/index.js';
import { yieldToNextPaint, type WorkbenchActionFeedback } from '../actions/index.ts';
import type { WorkbenchSampleItem } from '../sampleItems.ts';
import { selectWatchlist } from '../selectors/storeSelectors.ts';

/** Runtime dependencies for the workbench watchlist toggle action. */
export interface WatchlistActionDeps {
  readonly store: ReactiveStore<ClientState>;
  readonly feedback: WorkbenchActionFeedback;
  readonly heroEl: SbcHero | null;
  readonly detailsEl: SbcContentDetails | null;
  readonly renderState: () => void;
}

/** Creates the watchlist toggle with immediate busy state, paint yield, settled toast, and guard. */
export function createToggleWatchlist(deps: WatchlistActionDeps): (
  item: WorkbenchSampleItem,
  origin: 'hero' | 'details',
) => Promise<void> {
  const { store, feedback } = deps;
  const pushToast = (message: string): void => {
    store.dispatch('NOTIFICATION/PUSH', { message });
  };

  return async (item, origin) => {
    const key = `watchlist:${item.id}`;
    if (!feedback.begin(key, `Updating My List: ${item.title}…`)) return;

    const setBusy = (busy: boolean): void => {
      const next = busy ? 'watchlist' : null;
      if (origin === 'hero' && deps.heroEl) deps.heroEl.busyAction = next;
      if (origin === 'details' && deps.detailsEl) deps.detailsEl.busyAction = next;
    };
    setBusy(true);
    try {
      await yieldToNextPaint();
      const wasSaved = selectWatchlist(store).some((entry) => entry.id === item.id);
      store.dispatch('WATCHLIST/TOGGLE', item);

      const message = wasSaved
        ? `Removed from My List: ${item.title}`
        : `Added to My List: ${item.title}`;
      pushToast(message);
      feedback.settle(key, message);
    } catch (err) {
      const message = `Could not update My List: ${item.title}`;
      feedback.fail(key, message);
      pushToast(message);
    } finally {
      setBusy(false);
      deps.renderState();
    }
  };
}
