import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SbcSearchView } from '#src/index.js';
import { asDomDouble } from '#test-harness';
import { renderSearchView } from '../searchView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/searchView', () => {
  it('filters catalog items by searchQuery and propagates virtual-keyboard hint', () => {
    const searchViewEl = asDomDouble<SbcSearchView>({
      showVirtualKeyboard: false,
      query: '',
      results: [],
    });

    renderSearchView(
      createViewTestContext({
        route: '/search',
        searchQuery: 'Sintel',
        requiresVirtualKeyboard: true,
        els: { searchViewEl },
      }),
    );

    assert.equal(searchViewEl.showVirtualKeyboard, true);
    assert.equal(searchViewEl.query, 'Sintel');
    assert.ok(searchViewEl.results && searchViewEl.results.length >= 1);
    assert.ok(searchViewEl.results.some((r) => String(r['title']).includes('Sintel')));
  });
});
