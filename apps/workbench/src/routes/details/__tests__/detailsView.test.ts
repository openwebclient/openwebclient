import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcContentDetails } from '@openwebclient/ui-catalog';
import { MockElement, asDomDouble, mountComponent } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderDetailsView } from '../detailsView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

class TestPanelEl extends MockElement {
  dataset: Record<string, string> = {};
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
  override querySelector(sel: string): MockElement | null {
    if (sel.includes('data-details-not-found')) {
      return this.children.find((c) => c.attrs?.get('data-details-not-found') === 'true') ?? null;
    }
    if (sel.includes(SBC_TAGS.CONTENT_DETAILS)) {
      return this.children.find((c) => c instanceof SbcContentDetails || c.tagName === 'SBC-CONTENT-DETAILS') ?? null;
    }
    return this.children.find((c) => c.tagName === sel.toUpperCase()) ?? super.querySelector(sel);
  }
}

describe('workbench/views/detailsView', () => {
  it('hydrates <sbc-content-details> for /details/:id and shows Not-Found for invalid IDs', () => {
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestPanelEl(tag) });
    try {
      const target = SAMPLE_ITEMS[1] ?? SAMPLE_ITEMS[0];
      assert.ok(target);
      const { el: detailsEl, root } = mountComponent(SbcContentDetails);
      const panelMock = new TestPanelEl('section');
      panelMock.dataset['panel'] = 'details';
      const panel = asDomDouble<HTMLElement>(panelMock);
      panelMock.appendChild(asDomDouble<MockElement>(detailsEl));

      renderDetailsView(
        createViewTestContext({
          view: 'details',
          route: `/details/${target.id}`,
          params: { id: target.id },
          viewHost: panel,
          savedWatchlist: [target],
        }),
      );

      assert.equal(detailsEl.inWatchlist, true);
      assert.ok(root.innerHTML.includes(target.title));

      renderDetailsView(
        createViewTestContext({
          view: 'details',
          route: '/details/nonexistent',
          params: { id: 'nonexistent' },
          viewHost: panel,
          savedWatchlist: [target],
        }),
      );

      assert.equal(detailsEl.hidden, true);
      assert.ok(panel.querySelector('[data-details-not-found="true"]')?.innerHTML.includes('Title not found'));
      detailsEl.disconnectedCallback();
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
