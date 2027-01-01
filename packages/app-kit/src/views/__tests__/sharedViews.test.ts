import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MockElement, asDomDouble } from '../../../../../tests/helpers/domTestHarness.ts';
import {
  bindWatchlistPersistence,
  ensureSharedChildEl,
  mountSharedEl,
  readPersistedWatchlist,
  renderSharedBrowseView,
  renderSharedDetailsView,
  renderSharedLibraryView,
  renderSharedLiveTvView,
  renderSharedOpenMediaView,
  renderSharedPanelHeader,
  renderSharedPlayerView,
  renderSharedProfilesView,
  renderSharedSearchView,
  renderSharedSettingsView,
  renderSharedWatchlistView,
  resolveCatalogDetailsTarget,
  writePersistedWatchlist,
} from '../index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

class TestMockEl extends MockElement {
  dataset: Record<string, string> = {};
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
  override querySelector(sel: string): MockElement | null {
    if (sel.includes('data-details-not-found')) {
      return this.children.find((c) => c.attrs.get('data-details-not-found') === 'true') ?? null;
    }
    const tag = sel.toUpperCase();
    return this.children.find((c) => c.tagName === tag) ?? super.querySelector(sel);
  }
}

const withMockDocument = (run: () => void): void => {
  const prevDoc: unknown = Reflect.get(globalThis, 'document');
  Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestMockEl(tag) });
  try {
    run();
  } finally {
    if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
    else Reflect.set(globalThis, 'document', prevDoc);
  }
};

describe('app-kit/views', () => {
  it('mounts elements, renders panel headers, and persists watchlist in storage', () => {
    withMockDocument(() => {
      const host = asDomDouble<HTMLElement>(new TestMockEl('section'));
      const header = renderSharedPanelHeader(host, 'Settings <Test>', 'Diagnostics & Subtitle Preview');
      assert.ok(header.innerHTML.includes('Settings &lt;Test&gt;'));
      const child = ensureSharedChildEl(host, 'div.custom', 'div', (el) => { el.className = 'custom'; });
      assert.ok(child);
      const extra = mountSharedEl(host, 'span', { textContent: 'ok' });
      assert.equal(extra.textContent, 'ok');

      const mem = new Map<string, string>();
      const storage = {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => { mem.set(k, v); },
      };
      writePersistedWatchlist([{ id: 'sintel', title: 'Sintel' }], storage);
      assert.deepEqual(readPersistedWatchlist(storage), [{ id: 'sintel', title: 'Sintel' }]);

      let state = { watchlist: [{ id: 'sintel', title: 'Sintel' }] };
      const listeners = new Set<(s: typeof state) => void>();
      const unbind = bindWatchlistPersistence(
        {
          dispatch: () => {},
          subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
        },
        storage,
      );
      state = { watchlist: [{ id: 'sintel', title: 'Sintel' }, { id: 'cosmos', title: 'Cosmos' }] };
      for (const fn of listeners) fn(state);
      assert.equal(readPersistedWatchlist(storage).length, 2);
      unbind();
    });
  });

  it('renders settings union ceiling, details episode/not-found, and shared catalog/media views', () => {
    withMockDocument(() => {
      const settingsHost = asDomDouble<HTMLElement>(new TestMockEl('section'));
      let switcherMounted = false;
      let flowOpened = 0;
      const settingsRes = renderSharedSettingsView({
        host: settingsHost,
        settings: { subtitleLang: 'en' },
        deviceInfo: { targetId: 'desktop-web' },
        backendSummary: { diLayer: 'HTTPS / OTT Catalog', providerLabel: 'OpenClient OTT', endpoint: 'https://ott.local', sessionStatus: 'Guest' },
        subtitleStyle: { fontSize: 'large' },
        renderServerSwitcher: () => { switcherMounted = true; },
        onOpenConnectionFlow: () => { flowOpened += 1; },
      });
      assert.equal(switcherMounted, true);
      assert.equal((settingsRes.settingsRouterEl?.deviceInfo as Record<string, unknown> | null)?.['targetId'], 'desktop-web');
      assert.equal(settingsRes.settingsRouterEl?.backendSummary?.providerLabel, 'OpenClient OTT');
      assert.equal(settingsRes.connectionCardEl, null);
      assert.equal(settingsHost.querySelector('[data-settings-connection-card]'), null);
      assert.equal(settingsHost.querySelector('[data-settings-connect-cta]'), null);
      assert.equal((settingsRes.subtitlePreviewerEl?.subtitleStyle as Record<string, unknown> | null)?.['fontSize'], 'large');
      assert.ok(settingsHost.querySelector(SBC_TAGS.THEME_TOGGLE));
      settingsRes.settingsRouterEl?.dispatchEvent(asDomDouble<Event>({ type: 'sbc-open-connection-flow' }));
      assert.equal(flowOpened, 1);

      const catalog = [
        { id: 'series-1', title: 'Series 1', seasons: [{ episodes: [{ id: 'ep-201', title: 'Ep 201' }] }] },
      ];
      assert.equal(resolveCatalogDetailsTarget(catalog, 'ep-201')?.id, 'series-1');
      assert.equal(resolveCatalogDetailsTarget(catalog, 'missing'), null);

      const detailsMock = new TestMockEl('section');
      const detailsHost = asDomDouble<HTMLElement>(detailsMock);
      const detailsElMock = new TestMockEl(SBC_TAGS.CONTENT_DETAILS);
      const detailsEl = asDomDouble<HTMLElement>(detailsElMock);
      detailsMock.appendChild(detailsElMock);
      assert.equal(
        renderSharedDetailsView({
          host: detailsHost,
          detailsEl,
          items: catalog,
          routeId: 'nonexistent',
          isInWatchlist: () => false,
          buildItemDetails: (item) => ({ id: item.id }),
        }),
        null,
      );
      assert.equal(detailsEl.hidden, true);
      assert.ok(detailsHost.querySelector('[data-details-not-found="true"]')?.innerHTML.includes('Title not found'));

      const found = renderSharedDetailsView({
        host: detailsHost,
        detailsEl,
        items: catalog,
        routeId: 'ep-201',
        isInWatchlist: () => true,
        buildItemDetails: (item, saved) => ({ id: item.id, saved }),
      });
      assert.equal(found?.id, 'series-1');
      assert.equal(detailsEl.hidden, false);

      const libHost = asDomDouble<HTMLElement>(new TestMockEl('section'));
      renderSharedLibraryView({ host: libHost, category: 'anime', buildCollectionDetails: (cat) => ({ id: cat }) });
      assert.ok(libHost.querySelector(SBC_TAGS.CONTENT_DETAILS));

      const browseHost = asDomDouble<HTMLElement>(new TestMockEl('section'));
      const filtered = renderSharedBrowseView({
        host: browseHost,
        activeCategory: 'anime',
        activeScale: 0,
        baseItems: [{ id: '1', category: 'anime' }, { id: '2', category: 'scifi' }],
        buildScaledItems: () => [],
        matchesCategory: (it, c) => it['category'] === c,
      });
      assert.equal(filtered.length, 1);

      const largeBase = Array.from({ length: 120 }, (_, i) => ({ id: `live-${i + 1}`, category: 'anime' }));
      let scaledCall: { scale: number; baseLen: number | undefined } | null = null;
      const scaledPool = renderSharedBrowseView({
        host: browseHost,
        activeCategory: 'all',
        activeScale: 108,
        baseItems: largeBase,
        buildScaledItems: (scale, base) => {
          scaledCall = { scale, baseLen: base?.length };
          return [...(base ?? []), ...Array.from({ length: scale }, (_, j) => ({ id: `clone-${j}`, category: 'anime' }))];
        },
        matchesCategory: (it, c) => it['category'] === c,
      });
      assert.deepEqual(scaledCall, { scale: 108, baseLen: 120 });
      assert.equal(scaledPool.length, 228);

      const wlHost = asDomDouble<HTMLElement>(new TestMockEl('section'));
      const emptyEl = asDomDouble<HTMLElement>(new TestMockEl('div'));
      renderSharedWatchlistView({ host: wlHost, emptyEl, items: [{ id: '1' }] });
      assert.equal(emptyEl.hidden, true);

      const searchHost = asDomDouble<HTMLElement>(new TestMockEl('section'));
      const hits = renderSharedSearchView({
        host: searchHost,
        query: 'Sintel',
        showVirtualKeyboard: true,
        items: [{ id: '1', title: 'Sintel' }, { id: '2', title: 'Cosmos' }],
      });
      assert.equal(hits.length, 1);

      const seeded = new WeakSet<object>();
      const guide = asDomDouble<HTMLElement>(new MockElement(SBC_TAGS.LIVE_TV_GUIDE));
      let initCount = 0;
      renderSharedLiveTvView({ guideEl: guide, seededGuides: seeded, initGuide: () => { initCount += 1; } });
      renderSharedLiveTvView({ guideEl: guide, seededGuides: seeded, initGuide: () => { initCount += 1; } });
      assert.equal(initCount, 1);

      const openHost = asDomDouble<HTMLElement>(new TestMockEl('section'));
      renderSharedOpenMediaView({ host: openHost, deviceContext: { id: 'd' }, eventBus: { id: 'e' } });
      assert.ok(openHost.querySelector(SBC_TAGS.SOURCE_LAUNCHER));

      const profHost = asDomDouble<HTMLElement>(new TestMockEl('section'));
      renderSharedProfilesView({ host: profHost, profiles: [{ id: 'p1', name: 'Alex' }], activeProfileId: 'p1' });
      assert.ok(profHost.querySelector(SBC_TAGS.PROFILE_SWITCHER));

      const headingEl = asDomDouble<HTMLElement>(new MockElement('h1'));
      const subEl = asDomDouble<HTMLElement>(new MockElement('p'));
      renderSharedPlayerView({
        ensureMounted: () => ({ playerState: {} }),
        syncPlayer: () => {},
        headingEl,
        subEl,
        displayItem: { title: 'Sintel', kind: 'Movie', streamFormat: 'hls', synopsis: 'Short film' },
      });
      assert.equal(headingEl.textContent, 'Sintel');
      assert.ok(subEl.textContent?.includes('HLS'));
    });
  });
});
