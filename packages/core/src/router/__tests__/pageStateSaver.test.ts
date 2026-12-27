import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPageStateSaver } from '#core/router/pageStateSaver';

describe('createPageStateSaver', () => {
  it('should save and restore per-route scroll offsets, rail indices, and spatial focus with bounded LRU eviction', () => {
    const saver = createPageStateSaver({ maxEntries: 2 });
    saver.save('/browse', { scrollTop: 420, focusedId: 'card-7', railIndices: { trending: 4 } });
    saver.save('/search', { scrollTop: 80, focusedId: 'search-2' });

    const browse = saver.restore('/browse');
    assert.equal(browse?.scrollTop, 420);
    assert.equal(browse?.railIndices['trending'], 4);

    saver.save('/watchlist', { scrollTop: 150, focusedId: 'wl-1' });
    assert.equal(saver.size(), 2);
    assert.equal(saver.restore('/search'), null);

    let focused = false;
    const container = {
      scrollTop: 0,
      scrollLeft: 0,
      querySelector(sel: string) {
        return sel === '#card-7'
          ? { focus() { focused = true; } }
          : null;
      },
    };
    saver.applyToContainer('/browse', container);
    assert.equal(container.scrollTop, 420);
    assert.equal(focused, true);
  });
});
