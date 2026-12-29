import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCarousel } from '@openwebclient/ui-catalog';
import { mountComponent } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderHomeCarousels } from '../homeCarousels.ts';

describe('workbench/routes/home/homeCarousels', () => {
  it('populates home discovery carousels from the active catalog snapshot', () => {
    const { el: animeEl, root: animeRoot } = mountComponent(SbcCarousel);
    renderHomeCarousels(SAMPLE_ITEMS, {
      continueEl: null,
      animeEl,
      combatEl: null,
      scifiEl: null,
      noirEl: null,
      docsEl: null,
      musicEl: null,
    });
    assert.ok(animeRoot.innerHTML.length > 0);
    animeEl.disconnectedCallback();
  });
});
