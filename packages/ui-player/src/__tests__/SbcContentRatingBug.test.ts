import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcContentRatingBug } from '@openwebclient/ui-player/SbcContentRatingBug';
import { mountComponent } from '#test-harness';

describe('SbcContentRatingBug', () => {
  it('renders rating and advisory attributes and hides when visible=false', () => {
    const { el, root } = mountComponent(SbcContentRatingBug, {
      attrs: { rating: 'TV-MA', advisory: 'Language, Violence' },
    });
    assert.ok(root.innerHTML.includes('Rated TV-MA'));
    assert.ok(root.innerHTML.includes('Language, Violence'));

    el.setAttribute('rating', 'TV-PG');
    assert.ok(root.innerHTML.includes('Rated TV-PG'));

    el.setAttribute('visible', 'false');
    assert.equal(root.innerHTML, '');
  });
});
