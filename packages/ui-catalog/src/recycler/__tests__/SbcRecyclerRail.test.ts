import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcRecyclerRail } from '../SbcRecyclerRail.ts';
import { mountComponent } from '#test-harness';

describe('SbcRecyclerRail', () => {
  it('renders 16:9 artwork thumbnails and emits sbc-select-item on click', () => {
    const mounted = mountComponent(SbcRecyclerRail, {
      props: {
        titleText: 'Browse',
        items: [
          {
            id: 'm1',
            title: 'Sintel',
            kind: 'MOVIE',
            rating: 'PG',
            year: 2010,
            durationLabel: '15m',
            posterUrl: 'https://cdn.example/sintel.jpg',
          },
        ],
      },
    });

    try {
      const html = mounted.root.innerHTML;
      assert.ok(html.includes("background-image:url('https://cdn.example/sintel.jpg')"));
      assert.ok(html.includes('Mounted 1 / 1 nodes'));

      const btn = mounted.root.querySelector('button[data-id="m1"]');
      assert.ok(btn);
      btn.click();
      assert.equal(mounted.dispatched[0]?.type, 'sbc-select-item');
    } finally {
      mounted.el.disconnectedCallback();
    }
  });
});
