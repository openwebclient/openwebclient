import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SbcContentDetails,
  SbcDevToolsOverlay,
  SbcHero,
  SbcRecyclerRail,
} from '../../../../dist-lib/index.js';
import { mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

describe('Browse artwork, stateful watchlist toggle, and DevTools z-index/inert polish (#57/#58/#62/#63)', () => {
  it('should render 16:9 artwork thumbnails inside virtualized SbcRecyclerRail cards (#58)', () => {
    const mounted = mountComponent(SbcRecyclerRail);
    const rail = mounted.el;
    try {
      rail.items = [
        { id: 'm1', title: 'Sintel', kind: 'MOVIE', rating: 'PG', year: 2010, durationLabel: '15m', posterUrl: 'https://cdn.example/sintel.jpg' },
      ];
      const html = mounted.root.innerHTML;
      assert.ok(html.includes("background-image:url('https://cdn.example/sintel.jpg')"));
      assert.ok(html.includes('Mounted 1 / 1 nodes'));
    } finally {
      rail.disconnectedCallback();
    }
  });

  it('should toggle Add to List and Remove from List in SbcHero and SbcContentDetails (#62)', () => {
    const heroMounted = mountComponent(SbcHero);
    const detailsMounted = mountComponent(SbcContentDetails);
    const hero = heroMounted.el;
    const details = detailsMounted.el;
    try {
      hero.item = { id: 'a1', title: 'Test Movie', inWatchlist: false };
      assert.ok(heroMounted.root.innerHTML.includes('Add to List'));

      hero.inWatchlist = true;
      assert.ok(heroMounted.root.innerHTML.includes('Remove from List'));
      assert.ok(heroMounted.root.innerHTML.includes('aria-pressed="true"'));

      details.item = { id: 'a1', title: 'Test Movie', inWatchlist: true, episodes: [] };
      assert.ok(detailsMounted.root.innerHTML.includes('Remove from List'));
    } finally {
      hero.disconnectedCallback();
      details.disconnectedCallback();
    }
  });

  it('should elevate SbcDevToolsOverlay host [open] and disable manual layout controls when strictBinding is ON (#57/#63)', () => {
    const mounted = mountComponent(SbcDevToolsOverlay);
    const dev = mounted.el;
    try {
      dev.snapshot = {
        layoutControl: {
          activeMode: 'desktop-standard',
          navChrome: 'top-bar',
          strictBinding: true,
          isOverridden: false,
          overrideMode: 'auto',
          scale01: 0.6,
          containerWidth: 1280,
          containerHeight: 720,
          modeOptions: [{ id: 'auto', label: 'Auto' }, { id: 'mobile-compact', label: 'Mobile' }],
        },
      };
      dev.open = true;
      assert.equal(dev.hasAttribute('open'), true);
      const html = mounted.root.innerHTML;
      assert.ok(html.includes(':host([open]){position:relative;z-index:10001}'));
      assert.ok(html.includes('Auto layout is locked to live viewport size'));
      assert.ok(html.includes('data-layout-scale="true" aria-label="Dogfood Scale 0 to 1" disabled aria-disabled="true"'));
    } finally {
      dev.disconnectedCallback();
    }
  });
});
