import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCarousel, SbcHero } from '#src/index.js';
import { mountComponent } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderHomeView } from '../homeView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/homeView', () => {
  it('hydrates hero watchlist/previewGate state and home discovery carousels', () => {
    const first = SAMPLE_ITEMS[0];
    assert.ok(first);
    const { el: heroEl, root: heroRoot } = mountComponent(SbcHero);
    const { el: animeEl, root: animeRoot } = mountComponent(SbcCarousel);

    renderHomeView(
      createViewTestContext({
        savedWatchlist: [first],
        els: { heroEl, animeEl },
      }),
    );

    assert.equal(heroEl.inWatchlist, true);
    assert.ok(heroRoot.innerHTML.includes(first.title));
    assert.ok(animeRoot.innerHTML.length > 0);
    heroEl.disconnectedCallback();
    animeEl.disconnectedCallback();
  });
});
