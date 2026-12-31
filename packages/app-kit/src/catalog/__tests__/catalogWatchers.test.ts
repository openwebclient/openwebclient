import { STORE_ACTIONS } from '@openwebclient/core';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createDefaultClientState, createReactiveStore } from '@openwebclient/core/store/index';
import { setCatalogWatchers } from '../catalogWatchers.ts';

describe('setCatalogWatchers', () => {
  it('runs catalogWatchers transitions and cleans up cleanly on destroy', () => {
    const eventBus = createEventBus();
    const store = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
    const dispatched: Array<{ type: string; payload: unknown }> = [];
    const watchers = setCatalogWatchers({
      subscribe: store.subscribe,
      getState: store.getState,
      dispatch: (type, payload) => dispatched.push({ type, payload }),
    });

    watchers.install();
    store.dispatch(STORE_ACTIONS.STATE_PATCH, { selectedItemId: 'ep-42' });
    watchers.destroy();
    store.dispatch(STORE_ACTIONS.STATE_PATCH, { selectedItemId: 'ep-99' });

    assert.deepEqual(dispatched, [
      {
        type: 'CATALOG/FETCH_EPISODE',
        payload: { contentId: 'ep-42', episodeToGet: 'currentEpisode' },
      },
    ]);
  });
});
