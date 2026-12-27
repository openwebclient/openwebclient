import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCatalogFilterBar } from '../SbcCatalogFilterBar.ts';
import { mountComponent } from '#test-harness';

describe('SbcCatalogFilterBar', () => {
  it('renders filter selects and emits sbc-catalog-filter on change and reset', () => {
    const { el, root, dispatched } = mountComponent(SbcCatalogFilterBar, {
      props: { genres: ['all', 'Sci-Fi', 'Action'] },
    });

    const sortSel = root.querySelector('#f-sort');
    assert.ok(sortSel);
    sortSel.value = 'newest';
    sortSel.dispatchEvent({ type: 'change' });
    assert.equal(dispatched[0]?.type, 'sbc-catalog-filter');
    assert.equal(dispatched[0]?.detail['sort'], 'newest');

    root.querySelector('#btn-reset')?.click();
    assert.equal(dispatched[1]?.detail['sort'], 'popular');
    assert.equal(el.filters.sort, 'popular');
  });
});
