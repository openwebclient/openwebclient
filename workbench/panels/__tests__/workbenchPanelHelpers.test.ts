import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcBookReader, SbcCarousel, SbcLiveTvGuide } from '#src/index.js';
import { asDomDouble, mountComponent } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import {
  initWorkbenchLiveTv,
  renderComicsPanel,
  renderHomeCarousels,
} from '../workbenchPanelHelpers.ts';

describe('workbench/panels/workbenchPanelHelpers', () => {
  it('seeds Live TV guide and populates home carousels and comic reader', () => {
    const { el: guide, root: guideRoot } = mountComponent(SbcLiveTvGuide);
    initWorkbenchLiveTv(guide);
    assert.ok(guideRoot.innerHTML.includes('LIVE'));
    guide.disconnectedCallback();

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

    const { el: reader, root: readerRoot } = mountComponent(SbcBookReader);
    const pickerEl = asDomDouble<HTMLElement>({ innerHTML: '' });
    renderComicsPanel(pickerEl, reader, '');
    assert.ok(pickerEl.innerHTML.includes('data-comic='));
    assert.ok(readerRoot.innerHTML.length > 0);
    reader.disconnectedCallback();
  });
});
