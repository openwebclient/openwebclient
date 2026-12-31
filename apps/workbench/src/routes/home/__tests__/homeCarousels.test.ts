import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCarousel } from '@openwebclient/ui-catalog';
import { MockElement, asDomDouble, mountComponent } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderContractHomeRails, renderHomeCarousels } from '../homeCarousels.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

class TestRailsHost extends MockElement {
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
  override querySelector(sel: string): MockElement | null {
    if (sel.startsWith('#')) {
      const id = sel.slice(1);
      return this.children.find((c) => Reflect.get(c, 'id') === id || c.attrs?.get('id') === id) ?? null;
    }
    return super.querySelector(sel);
  }
}

describe('workbench/routes/home/homeCarousels', () => {
  it('populates home discovery carousels and hides empty fallback carousels', () => {
    const { el: animeEl, root: animeRoot } = mountComponent(SbcCarousel);
    const { el: continueEl } = mountComponent(SbcCarousel);
    renderHomeCarousels(SAMPLE_ITEMS, {
      continueEl,
      animeEl,
      combatEl: null,
      scifiEl: null,
      noirEl: null,
      docsEl: null,
      musicEl: null,
    });
    assert.ok(animeRoot.innerHTML.length > 0);
    assert.equal(animeEl.hidden, false);
    assert.equal(continueEl.hidden, SAMPLE_ITEMS.every((i) => (i.progressPct ?? 0) <= 0));
    animeEl.disconnectedCallback();
    continueEl.disconnectedCallback();
  });

  it('renders only non-empty contract-derived rails and removes stale rails', () => {
    const host = new TestRailsHost('div');
    const stale = new MockElement(SBC_TAGS.CAROUSEL);
    Reflect.set(stale, 'id', 'carousel-stale');
    Reflect.set(stale, 'remove', () => {
      const idx = host.children.indexOf(stale);
      if (idx >= 0) host.children.splice(idx, 1);
    });
    host.appendChild(stale);

    const prevDoc = globalThis.document;
    globalThis.document = asDomDouble<Document>({
      createElement: (tag: string) => (tag === SBC_TAGS.CAROUSEL ? mountComponent(SbcCarousel).el : new MockElement(tag)),
    });

    try {
      renderContractHomeRails(asDomDouble<HTMLElement>(host), [
        { id: 'carousel-empty', title: 'Empty', kind: 'rail', items: [] },
        { id: 'carousel-live', title: 'Recently Added', kind: 'rail', items: SAMPLE_ITEMS.slice(0, 2) },
      ]);
    } finally {
      globalThis.document = prevDoc;
    }

    assert.equal(host.children.length, 1);
    assert.equal(Reflect.get(host.children[0]!, 'id'), 'carousel-live');
    assert.equal(host.children[0]?.getAttribute('title'), 'Recently Added');
    assert.equal(host.children[0]?.getAttribute('data-rail-kind'), 'rail');
  });
});
