import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SbcCarousel } from '#src/index.js';
import { asDomDouble } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderWatchlistView } from '../watchlistView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/watchlistView', () => {
  it('toggles empty card vs saved watchlist carousel', () => {
    const watchlistEmptyEl = asDomDouble<HTMLElement>({ hidden: false });
    const watchlistEl = asDomDouble<SbcCarousel>({ hidden: true, items: [] });

    renderWatchlistView(
      createViewTestContext({
        route: '/watchlist',
        savedWatchlist: [],
        els: { watchlistEmptyEl, watchlistEl },
      }),
    );
    assert.equal(watchlistEmptyEl.hidden, false);
    assert.equal(watchlistEl.hidden, true);

    const first = SAMPLE_ITEMS[0];
    assert.ok(first);
    renderWatchlistView(
      createViewTestContext({
        route: '/watchlist',
        savedWatchlist: [first],
        els: { watchlistEmptyEl, watchlistEl },
      }),
    );
    assert.equal(watchlistEmptyEl.hidden, true);
    assert.equal(watchlistEl.hidden, false);
    assert.equal(watchlistEl.items?.length, 1);
  });
});
