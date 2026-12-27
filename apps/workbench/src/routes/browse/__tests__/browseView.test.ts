import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { asDomDouble } from '#test-harness';
import type { SbcRecyclerRail } from '#src/index.js';
import { renderBrowseView } from '../browseView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/browseView', () => {
  it('filters catalog by category, supports load-test scaling, and toggles filter pill active classes', () => {
    const toggled: Array<{ cat: string; active: boolean }> = [];
    const pill = {
      dataset: { category: 'anime' },
      classList: { toggle: (_cls: string, force?: boolean) => { toggled.push({ cat: 'anime', active: Boolean(force) }); } },
    };
    const browseFiltersEl = asDomDouble<HTMLElement>({ querySelectorAll: () => [pill] });
    const browseEl = asDomDouble<SbcRecyclerRail>({ titleText: '', items: [] });

    renderBrowseView(
      createViewTestContext({
        route: '/browse',
        activeCategory: 'anime',
        activeScale: 120,
        els: { browseFiltersEl, browseEl },
      }),
    );

    assert.deepEqual(toggled, [{ cat: 'anime', active: true }]);
    assert.ok(browseEl.titleText?.startsWith('ANIME ('));
    assert.ok(browseEl.items && browseEl.items.length > 0);
    assert.ok(browseEl.items.every((item) => item['category'] === 'anime'));
  });
});
