import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcContentDetails } from '#src/index.js';
import { mountComponent } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderDetailsView } from '../detailsView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/detailsView', () => {
  it('hydrates <sbc-content-details> for /details/:id with watchlist status', () => {
    const target = SAMPLE_ITEMS[1] ?? SAMPLE_ITEMS[0];
    assert.ok(target);
    const { el: detailsEl, root } = mountComponent(SbcContentDetails);

    renderDetailsView(
      createViewTestContext({
        route: `/details/${target.id}`,
        params: { id: target.id },
        savedWatchlist: [target],
        els: { detailsEl },
      }),
    );

    assert.equal(detailsEl.inWatchlist, true);
    assert.ok(root.innerHTML.includes(target.title));
    detailsEl.disconnectedCallback();
  });
});
