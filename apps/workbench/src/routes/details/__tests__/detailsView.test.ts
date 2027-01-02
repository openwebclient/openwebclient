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

  it('loads and renders series details via item.seriesId when viewing an episode route', async () => {
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestPanelEl(tag) });
    try {
      const { el: detailsEl, root } = mountComponent(SbcContentDetails);
      const panelMock = new TestPanelEl('section');
      const panel = asDomDouble<HTMLElement>(panelMock);
      panelMock.appendChild(asDomDouble<MockElement>(detailsEl));

      const epItem = { ...(SAMPLE_ITEMS[0]!), id: 'ep-99', title: 'Episode 99', kind: 'Episode', seriesId: 'ser-42' };
      const seriesItem = { ...(SAMPLE_ITEMS[0]!), id: 'ser-42', title: 'Parent Series', kind: 'Series' };
      const requestedIds: string[] = [];

      renderDetailsView(createViewTestContext({
        view: 'details',
        route: '/details/ep-99',
        params: { id: 'ep-99' },
        viewHost: panel,
        activeItems: [epItem],
        activeBackend: {
          flavor: 'jellyfin',
          backendId: 'jf-ep-test',
          label: 'JF',
          items: [epItem],
          profiles: [],
          capabilitiesSummary: 'JF',
          loadSeriesDetails: async (seriesId) => {
            requestedIds.push(seriesId);
            return {
              seriesItem,
              seasons: [{ id: 's-1', title: 'Season 1', seasonNumber: 1 }],
              episodes: [
                { id: 'ep-98', title: 'Ep 98', seasonId: 's-1', seasonNumber: 1, episodeNumber: 1 },
                { id: 'ep-99', title: 'Ep 99', seasonId: 's-1', seasonNumber: 1, episodeNumber: 2 },
              ],
              featuredEpisode: { id: 'ep-99', title: 'Ep 99', seasonId: 's-1', seasonNumber: 1, episodeNumber: 2 },
            };
          },
        },
      }));

      await new Promise((r) => setTimeout(r, 0));
      assert.deepEqual(requestedIds, ['ser-42']);
      assert.ok(root.innerHTML.includes('Ep 99'));
      assert.ok(root.innerHTML.includes('Ep 98'));
      detailsEl.disconnectedCallback();
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
