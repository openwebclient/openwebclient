import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EXTENDED_ROUTE_SLICES } from '@openwebclient/app-kit/routing';
import { MockElement, asDomDouble } from '#test-harness';
import { createViewTestContext } from '../../__fixtures__/viewTestContext.ts';
import { renderBrowseView } from '../browse/index.ts';
import { renderComicsView } from '../comics/index.ts';
import { renderLibraryView } from '../library/index.ts';
import { renderLiveTvView } from '../live-tv/index.ts';
import { renderOpenMediaView } from '../open-media/index.ts';
import { renderProfilesView } from '../profiles/index.ts';
import { renderReaderView } from '../reader/index.ts';
import { renderSearchView } from '../search/index.ts';
import { EXTENDED_VIEW_LOADERS } from '../shared/extendedSharedRoutes.ts';
import { renderWatchlistView } from '../watchlist/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

class TestViewHost extends MockElement {
  id = '';
  className = '';
  bookState = { chapterId: '', pages: [], currentPage: 0 };
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
  override querySelector(sel: string): MockElement | null {
    if (sel.startsWith('#')) {
      const id = sel.slice(1);
      return this.children.find((c) => (c instanceof TestViewHost && c.id === id) || c.attrs?.get('id') === id) ?? null;
    }
    return this.children.find((c) => c.tagName === sel.toUpperCase()) ?? super.querySelector(sel);
  }
}

describe('workbench/routes/sharedRouteAdapters', () => {
  it('mounts <sbc-book-reader> only on reader view and delegates core shared routes cleanly', () => {
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestViewHost(tag) });
    try {
      const browseHost = new TestViewHost('section');
      renderBrowseView(createViewTestContext({ view: 'browse', route: '/browse', viewHost: asDomDouble<HTMLElement>(browseHost) }));
      assert.ok(browseHost.querySelector('#browse-carousel'));
      assert.equal(browseHost.querySelector(SBC_TAGS.BOOK_READER), null);

      const readerHost = new TestViewHost('section');
      renderReaderView(createViewTestContext({ view: 'reader', route: '/reader', viewHost: asDomDouble<HTMLElement>(readerHost) }));
      assert.ok(readerHost.querySelector('#book-reader'));

      const libHost = new TestViewHost('section');
      renderLibraryView(createViewTestContext({ view: 'library', route: '/library/anime', params: { id: 'anime' }, viewHost: asDomDouble<HTMLElement>(libHost) }));
      assert.ok(libHost.querySelector('#library-details'));

      const comicsHost = new TestViewHost('section');
      renderComicsView(createViewTestContext({ view: 'comics', route: '/comics', viewHost: asDomDouble<HTMLElement>(comicsHost) }));
      assert.ok(comicsHost.querySelector('#comic-picker'));

      const liveHost = new TestViewHost('section');
      renderLiveTvView(createViewTestContext({ view: 'live-tv', route: '/live-tv', viewHost: asDomDouble<HTMLElement>(liveHost) }));
      assert.ok(liveHost.querySelector('#live-tv-guide'));

      const openHost = new TestViewHost('section');
      renderOpenMediaView(createViewTestContext({ view: 'open-media', route: '/open-media', viewHost: asDomDouble<HTMLElement>(openHost) }));
      assert.ok(openHost.querySelector('#source-launcher'));

      const profHost = new TestViewHost('section');
      renderProfilesView(createViewTestContext({
        view: 'profiles',
        route: '/profiles',
        viewHost: asDomDouble<HTMLElement>(profHost),
        activeBackend: { backendId: 'mock', flavor: 'jellyfin', label: 'Mock', items: [], capabilitiesSummary: 'mock', profiles: [{ id: 'p-1', name: 'Primary' }] },
      }));
      assert.ok(profHost.querySelector('#profiles'));

      const searchHost = new TestViewHost('section');
      renderSearchView(createViewTestContext({ view: 'search', route: '/search', searchQuery: 'Sintel', viewHost: asDomDouble<HTMLElement>(searchHost) }));
      assert.ok(searchHost.querySelector('#search-view'));

      const watchHost = new TestViewHost('section');
      renderWatchlistView(createViewTestContext({ view: 'watchlist', route: '/watchlist', viewHost: asDomDouble<HTMLElement>(watchHost) }));
      assert.ok(watchHost.querySelector('#watchlist-carousel'));
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });

  it('defines exhaustive EXTENDED_VIEW_LOADERS for all 26 extended views', async () => {
    const extIds = EXTENDED_ROUTE_SLICES.map((s) => s.id);
    assert.equal(Object.keys(EXTENDED_VIEW_LOADERS).length, 26);
    for (const id of extIds) {
      const mod = await EXTENDED_VIEW_LOADERS[id]();
      assert.equal(typeof mod, 'function', `extended loader for ${id} should resolve to a renderer`);
    }

    const serversRenderer = await EXTENDED_VIEW_LOADERS.servers();
    assert.equal(typeof serversRenderer, 'function');
    const navigated: string[] = [];
    if (typeof serversRenderer === 'function') {
      serversRenderer(createViewTestContext({
        view: 'servers',
        route: '/servers',
        router: asDomDouble({ getCurrent: () => ({ path: '/servers' }), navigate: (p: string) => { navigated.push(p); } }),
      }));
      await new Promise((r) => setTimeout(r, 280));
    }
    assert.deepEqual(navigated, ['/settings?tab=servers']);
  });
});
