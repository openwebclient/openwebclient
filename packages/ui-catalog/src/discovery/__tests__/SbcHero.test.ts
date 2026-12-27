import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcHero } from '../SbcHero.ts';
import { mountComponent } from '#test-harness';

describe('SbcHero', () => {
  it('emits sbc-hero-action, toggles watchlist state, and supports preview controls with teardown', () => {
    const { el, root, dispatched } = mountComponent(SbcHero, {
      props: {
        item: {
          id: 'show-1',
          title: 'Orbital Dynamics',
          rating: 'PG',
          year: 2026,
          synopsis: 'Reference documentary.',
          backdropUrl: 'https://example.invalid/backdrop.jpg',
          previewUrl: 'https://example.invalid/preview.mp4',
          inWatchlist: false,
        },
      },
    });

    assert.ok(root.innerHTML.includes('Add to List'));
    el.inWatchlist = true;
    assert.ok(root.innerHTML.includes('Remove from List'));
    assert.ok(root.innerHTML.includes('aria-pressed="true"'));

    root.querySelector('button[data-action="play"]')?.click();
    assert.equal(dispatched[0]?.type, 'sbc-hero-action');
    assert.equal(dispatched[0]?.detail['action'], 'play');

    root.querySelector('button[data-preview-toggle="true"]')?.click();
    assert.match(root.innerHTML, /<video class="hero-video"/);
    assert.match(root.innerHTML, /data-preview-mute="true"/);

    root.querySelector('button[data-preview-mute="true"]')?.click();
    assert.match(root.innerHTML, /Sound/);

    const beforeBusy = dispatched.length;
    el.busyAction = 'play';
    assert.match(root.innerHTML, /data-action="play"[^>]*aria-busy="true"/);
    assert.match(root.innerHTML, /Loading…/);
    root.querySelector('button[data-action="play"]')?.click();
    assert.equal(dispatched.length, beforeBusy, 'busy hero action must guard duplicate activation');
    el.busyAction = 'watchlist';
    assert.match(root.innerHTML, /Updating…/);
    el.busyAction = null;
    root.querySelector('button[data-action="play"]')?.click();
    assert.equal(dispatched.length, beforeBusy + 1);

    el.disconnectedCallback();
  });
});
