import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcCarousel, SbcHero } from '@openwebclient/ui-catalog';
import { MockElement, asDomDouble, mountComponent } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderHomeView } from '../homeView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

class TestHomeHost extends MockElement {
  id = '';
  className = '';
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
  override querySelector(sel: string): MockElement | null {
    if (sel === SBC_TAGS.HERO) return this.children.find((c) => c instanceof SbcHero || c.tagName === 'SBC-HERO') ?? null;
    if (sel === '.sbc-home-rails') return this.children.find((c) => c.attrs?.get('class')?.includes('sbc-home-rails') || (c instanceof TestHomeHost && c.className.includes('sbc-home-rails'))) ?? null;
    if (sel.startsWith('#')) {
      const id = sel.slice(1);
      return this.children.find((c) => c.attrs?.get('id') === id || (c instanceof TestHomeHost && c.id === id) || c === this.children.find((x) => Reflect.get(x, 'id') === id)) ?? null;
    }
    return super.querySelector(sel);
  }
}

describe('workbench/views/homeView', () => {
  it('hydrates hero watchlist/previewGate state and home discovery carousels inside viewHost', () => {
    const first = SAMPLE_ITEMS[0];
    assert.ok(first);
    const { el: heroEl, root: heroRoot } = mountComponent(SbcHero);
    const { el: animeEl, root: animeRoot } = mountComponent(SbcCarousel);
    const railsMock = new TestHomeHost('div');
    railsMock.className = 'sbc-home-rails';
    animeEl.id = 'carousel-anime';
    railsMock.appendChild(asDomDouble<MockElement>(animeEl));

    const hostMock = new TestHomeHost('section');
    hostMock.appendChild(asDomDouble<MockElement>(heroEl));
    hostMock.appendChild(railsMock);

    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestHomeHost(tag) });
    try {
      renderHomeView(
        createViewTestContext({
          viewHost: asDomDouble<HTMLElement>(hostMock),
          savedWatchlist: [first],
        }),
      );

      assert.equal(heroEl.inWatchlist, true);
      assert.ok(heroRoot.innerHTML.includes(first.title));
      assert.ok(animeRoot.innerHTML.length > 0);
      heroEl.disconnectedCallback();
      animeEl.disconnectedCallback();
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
