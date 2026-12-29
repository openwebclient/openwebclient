import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderSharedHomeHero, renderSharedHomeRails, type SharedCarouselElementLike, type SharedHeroElementLike } from '../index.ts';

describe('@openwebclient/app-kit/views sharedHomeViews', () => {
  it('configures full-bleed hero with preview gate attributes and watchlist state', () => {
    const attrs = new Map<string, string>();
    const hero: SharedHeroElementLike = {
      setAttribute: (k, v) => { attrs.set(k, v); },
    };
    renderSharedHomeHero(hero, {
      item: { id: 'sintel', title: 'Sintel' },
      inWatchlist: true,
      allowAutoplayPreview: false,
      previewGate: { clientClass: 'mobile', lowMemoryMode: true },
    });
    assert.equal(attrs.get('full-bleed'), '');
    assert.equal(attrs.get('data-preview-gated'), 'suppressed');
    assert.equal(hero.autoplayPreview, false);
    assert.equal(hero.inWatchlist, true);
    assert.deepEqual(hero.item, { id: 'sintel', title: 'Sintel' });
  });

  it('mounts home rails cleanly into container', () => {
    const children: SharedCarouselElementLike[] = [];
    const container = {
      innerHTML: 'stale',
      appendChild: (node: SharedCarouselElementLike) => { children.push(node); },
    };
    const mounted = renderSharedHomeRails(
      container,
      [{ title: 'Continue Watching', items: [{ id: '1' }] }],
      () => ({}),
    );
    assert.equal(container.innerHTML, '');
    assert.equal(mounted.length, 1);
    assert.equal(children[0]?.titleText, 'Continue Watching');
    assert.equal(children[0]?.items?.length, 1);
  });
});
