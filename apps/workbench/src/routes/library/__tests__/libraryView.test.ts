import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcContentDetails } from '#src/index.js';
import { mountComponent } from '#test-harness';
import { renderLibraryView } from '../libraryView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/libraryView', () => {
  it('hydrates dedicated libraryDetailsEl collection view for /library/:category', () => {
    const { el: libraryDetailsEl, root } = mountComponent(SbcContentDetails);

    renderLibraryView(
      createViewTestContext({
        route: '/library/anime',
        params: { category: 'anime' },
        els: { libraryDetailsEl },
      }),
    );

    assert.ok(root.innerHTML.includes('Open Anime &amp; Classic Animation') || root.innerHTML.includes('Open Anime'));
    assert.ok(root.innerHTML.includes('data-content-kind="collection"'));
    libraryDetailsEl.disconnectedCallback();
  });
});
