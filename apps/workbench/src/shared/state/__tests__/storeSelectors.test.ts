import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDeviceContext } from '@openwebclient/platform';
import { STORE_ACTIONS, createEventBus, createReactiveStore } from '@openwebclient/core';
import { createPlaybackEngine } from '@openwebclient/media-core';
import { SbcGuidedTour } from '@openwebclient/ui-chrome';
import { mountComponent } from '#test-harness';
import { GUIDED_TOUR_STEPS } from '#workbench-guided-tour';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import {
  selectNotifications,
  selectPlayerState,
  selectPlayerStatus,
  selectPlayerUpNext,
  selectSettings,
  selectTourSnapshot,
  selectWatchlist,
} from '../storeSelectors.ts';

describe('workbench/selectors/storeSelectors', () => {
  it('reads watchlist, settings, notifications, playback state, and tour snapshot via selectors', () => {
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    store.dispatch(STORE_ACTIONS.WATCHLIST_TOGGLE, { id: 'w-1', title: 'Watch Item' });
    store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message: 'Added' });

    assert.equal(selectWatchlist(store).length, 1);
    assert.ok(selectSettings(store));
    assert.equal(selectNotifications(store).length, 1);

    const player = createPlaybackEngine({
      deviceContext: createDeviceContext({ targetId: 'desktop-web' }),
      eventBus,
      store,
    });
    const mainItem = SAMPLE_ITEMS[0];
    const upNextItem = SAMPLE_ITEMS[1] ?? mainItem;
    assert.ok(mainItem);
    assert.ok(upNextItem);
    player.load(mainItem, { upNextItem });
    assert.equal(selectPlayerState(player).status, 'playing');
    assert.equal(selectPlayerStatus(player), 'playing');
    assert.equal(selectPlayerUpNext(player)?.id, upNextItem.id);

    const { el: tour } = mountComponent(SbcGuidedTour);
    tour.steps = GUIDED_TOUR_STEPS;
    assert.equal(selectTourSnapshot(tour, 3).totalCount, 3);
    assert.equal(selectTourSnapshot(null, 3).totalCount, 3);
    tour.disconnectedCallback();
  });
});
