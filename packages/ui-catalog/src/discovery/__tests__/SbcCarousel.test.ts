import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCarousel } from '../SbcCarousel.ts';
import { mountComponent } from '#test-harness';

describe('SbcCarousel', () => {
  it('renders items with resume progress bar and emits sbc-select-item', () => {
    const carousel = mountComponent(SbcCarousel, {
      props: {
        titleText: 'Featured',
        items: [{ id: 'show-1', title: 'Orbital Dynamics', rating: 'PG', year: 2026, progressPct: 42 }],
      },
    });

    assert.match(carousel.root.innerHTML, /progress-fill" style="width:42%"/);
    carousel.root.querySelector('button[data-id="show-1"]')?.click();
    assert.equal(carousel.dispatched[0]?.type, 'sbc-select-item');
  });
});
