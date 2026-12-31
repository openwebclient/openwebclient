import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/app-kit/player';
import { createClientRouter, createEventBus, createReactiveStore } from '@openwebclient/core';
import { createDeviceContext } from '@openwebclient/platform';
import { createPlaybackEngine } from '@openwebclient/media-core';
import type { SbcContentDetails, SbcHero } from '@openwebclient/ui-catalog';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { asDomDouble } from '#test-harness';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { createActionFeedback } from '../../../shared/index.ts';
import { bindWorkbenchEvents } from '../bindWorkbenchEvents.ts';

describe('workbench/events/bindWorkbenchEvents', () => {
  it('wires navigation, utility, search, setting, and notification listeners cleanly', () => {
    const docListeners = new Map<string, (ev: Event) => void>();
    const winListeners = new Map<string, (ev: Event) => void>();
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;

    Reflect.set(globalThis, 'document', {
      addEventListener(type: string, fn: (ev: Event) => void) {
        docListeners.set(type, fn);
      },
    });
    Reflect.set(globalThis, 'window', {
      addEventListener(type: string, fn: (ev: Event) => void) {
        winListeners.set(type, fn);
      },
    });

    try {
      const eventBus = createEventBus();
      const store = createReactiveStore({ eventBus });
      const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
      const player = createPlaybackEngine({ deviceContext, eventBus, store });
      const router = createClientRouter({
        eventBus,
        routes: WORKBENCH_ROUTES,
        runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
      });

      const utilActions: string[] = [];
      let searchQ = '';
      let renders = 0;
      const renderState = () => { renders += 1; };
      router.subscribe(() => { renderState(); });

      bindWorkbenchEvents({
        router,
        store,
        getPlayer: () => player,
        getActiveItems: () => SAMPLE_ITEMS,
        getStreamLoaded: () => false,
        setSearchQuery: (q) => { searchQ = q; },
        openDetails() {},
        playItem: async () => {},
        downloadItem: async () => {},
        removeDownload() {},
        onSelectSeason() {},
        onUtilityAction: (a) => utilActions.push(a),
        onSelectCategory() {},
        onSelectComic() {},
        onKeyDown() {},
        renderState,
        browseFilters: null,
        comicPicker: null,
      });

      const rendersBeforeNav = renders;
      docListeners.get('sbc-navigate')?.(new CustomEvent('sbc-navigate', { detail: { path: '/browse' } }));
      assert.equal(router.getCurrent().path, '/browse');
      assert.equal(renders, rendersBeforeNav + 1, 'renderState must fire exactly once per navigation');

      docListeners.get('sbc-nav-utility')?.(new CustomEvent('sbc-nav-utility', { detail: { action: 'toggle-theme' } }));
      assert.deepEqual(utilActions, ['toggle-theme']);

      docListeners.get('sbc-search')?.(new CustomEvent('sbc-search', { detail: { query: 'cosmos' } }));
      assert.equal(searchQ, 'cosmos');
      assert.ok(renders >= 2);
      assert.ok(winListeners.has('keydown'));
      assert.equal(winListeners.has('pagehide'), false);
      assert.ok(winListeners.has('pageshow'));
      const rendersBeforePageShow = renders;
      winListeners.get('pageshow')?.(new Event('pageshow'));
      assert.equal(renders, rendersBeforePageShow + 1);
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
      Reflect.set(globalThis, 'window', prevWin);
    }
  });

  it('wires download, play-next, season select, remove, and watchlist pending/settled feedback', async () => {
    type Listener = (ev: Event) => unknown;
    const docListeners = new Map<string, Listener>();
    const winListeners = new Map<string, Listener>();
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    Reflect.set(globalThis, 'document', {
      addEventListener(type: string, fn: Listener) { docListeners.set(type, fn); },
    });
    Reflect.set(globalThis, 'window', {
      addEventListener(type: string, fn: Listener) { winListeners.set(type, fn); },
    });

    try {
      const eventBus = createEventBus();
      const store = createReactiveStore({ eventBus });
      const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
      const player = createPlaybackEngine({ deviceContext, eventBus, store });
      const router = createClientRouter({
        eventBus,
        routes: WORKBENCH_ROUTES,
        runtimeGlobal: { location: { protocol: 'https:', pathname: '/details/series-002', search: '' } },
      });
      const statusAttrs = new Map<string, string>();
      const statusEl = asDomDouble<HTMLElement>({
        textContent: '',
        setAttribute(k: string, v: string) { statusAttrs.set(k, v); },
      });
      const feedback = createActionFeedback({ statusEl });
      const heroEl = asDomDouble<SbcHero>({ busyAction: null });
      const detailsEl = asDomDouble<SbcContentDetails>({ busyAction: null, busyEpisodeId: null });
      const playerEl = asDomDouble<SbcVideoPlayer>({ busyCommand: null });

      const played: Array<{ id: string; source?: string }> = [];
      const downloaded: Array<{ id: string; source?: string }> = [];
      let releaseDownload: () => void = () => {};
      const downloadGate = new Promise<void>((resolve) => { releaseDownload = resolve; });
      const removed: string[] = [];
      const selectedSeasons: Array<[string, string]> = [];
      let renders = 0;

      bindWorkbenchEvents({
        router,
        store,
        feedback,
        heroEl,
        detailsEl,
        getPlayer: () => player,
        getPlayerEl: () => playerEl,
        getActiveItems: () => SAMPLE_ITEMS,
        getActivePlayingItem: () => SAMPLE_ITEMS[0] ?? null,
        getStreamLoaded: () => false,
        setSearchQuery() {},
        openDetails() {},
        playItem: async (item, source) => { played.push({ id: item.id, ...(source ? { source } : {}) }); },
        downloadItem: async (item, source) => {
          downloaded.push({ id: item.id, ...(source ? { source } : {}) });
          if (source === 'player') await downloadGate;
        },
        removeDownload: (itemId) => { removed.push(itemId); },
        onSelectSeason: (itemId, seasonId) => { selectedSeasons.push([itemId, seasonId]); },
        onUtilityAction() {},
        onSelectCategory() {},
        onSelectComic() {},
        onKeyDown() {},
        renderState: () => { renders += 1; },
        browseFilters: null,
        comicPicker: null,
      });

      const item = SAMPLE_ITEMS[0];
      assert.ok(item);

      // Watchlist toggle: immediate busy state + settled status + truthful toast.
      const watchlistPending = docListeners.get('sbc-hero-action')?.(
        new CustomEvent('sbc-hero-action', { detail: { action: 'watchlist', item } }),
      );
      assert.equal(heroEl.busyAction, 'watchlist');
      assert.equal(statusAttrs.get('aria-busy'), 'true');
      assert.match(statusEl.textContent ?? '', /^Updating My List:/);
      await watchlistPending;
      assert.equal(heroEl.busyAction, null);
      assert.equal(statusEl.textContent?.includes('run #1'), true);
      assert.equal(statusAttrs.get('data-state'), 'settled');
      assert.equal(statusEl.textContent?.startsWith('Added to My List:'), true);
      assert.equal(store.getState().watchlist.length, 1);

      await docListeners.get('sbc-details-action')?.(
        new CustomEvent('sbc-details-action', { detail: { action: 'download', item } }),
      );
      assert.deepEqual(downloaded, [{ id: item.id, source: 'details' }]);

      await docListeners.get('sbc-details-action')?.(
        new CustomEvent('sbc-details-action', { detail: { action: 'play', item } }),
      );
      assert.deepEqual(played, [{ id: item.id, source: 'details' }]);

      docListeners.get('sbc-select-season')?.(
        new CustomEvent('sbc-select-season', { detail: { item: { id: 'series-002' }, seasonId: 's-201' } }),
      );
      assert.deepEqual(selectedSeasons, [['series-002', 's-201']]);

      docListeners.get('sbc-download-action')?.(
        new CustomEvent('sbc-download-action', { detail: { action: 'remove', itemId: 'feature-001' } }),
      );
      assert.deepEqual(removed, ['feature-001']);

      // Player download command sets immediate player busy state and routes to the download handler.
      player.load(item, { upNextItem: SAMPLE_ITEMS[1] ?? null });
      const downloadEventPromise = docListeners.get('sbc-player-action')?.(
        new CustomEvent('sbc-player-action', { detail: { command: PLAYER_COMMAND.DOWNLOAD } }),
      );
      assert.equal(playerEl.busyCommand, PLAYER_COMMAND.DOWNLOAD);
      assert.deepEqual(downloaded.at(-1), { id: item.id, source: 'player' });
      releaseDownload();
      await downloadEventPromise;
      assert.equal(playerEl.busyCommand, null);

      // Player play-next command advances to the engine's upNextItem.
      await docListeners.get('sbc-player-action')?.(
        new CustomEvent('sbc-player-action', { detail: { command: PLAYER_COMMAND.PLAY_NEXT } }),
      );
      assert.deepEqual(played.at(-1), { id: SAMPLE_ITEMS[1]?.id, source: 'player' });
      assert.ok(renders >= 1);
      assert.ok(winListeners.has('keydown'));
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
      Reflect.set(globalThis, 'window', prevWin);
    }
  });

  it('registers zero pagehide listeners and removes all bound window/document listeners on dispose', () => {
    type Listener = (ev: Event) => unknown;
    const docListeners = new Map<string, Set<Listener>>();
    const winListeners = new Map<string, Set<Listener>>();
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;

    const trackAdd = (map: Map<string, Set<Listener>>, type: string, fn: Listener): void => {
      const set = map.get(type) ?? new Set<Listener>();
      set.add(fn);
      map.set(type, set);
    };
    const trackRemove = (map: Map<string, Set<Listener>>, type: string, fn: Listener): void => {
      map.get(type)?.delete(fn);
    };

    Reflect.set(globalThis, 'document', {
      addEventListener(type: string, fn: Listener) { trackAdd(docListeners, type, fn); },
      removeEventListener(type: string, fn: Listener) { trackRemove(docListeners, type, fn); },
    });
    Reflect.set(globalThis, 'window', {
      addEventListener(type: string, fn: Listener) { trackAdd(winListeners, type, fn); },
      removeEventListener(type: string, fn: Listener) { trackRemove(winListeners, type, fn); },
    });

    try {
      const eventBus = createEventBus();
      const store = createReactiveStore({ eventBus });
      const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
      const player = createPlaybackEngine({ deviceContext, eventBus, store });
      const router = createClientRouter({
        eventBus,
        routes: WORKBENCH_ROUTES,
        runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
      });

      const dispose = bindWorkbenchEvents({
        router,
        store,
        getPlayer: () => player,
        getActiveItems: () => SAMPLE_ITEMS,
        getStreamLoaded: () => false,
        setSearchQuery() {},
        openDetails() {},
        playItem: async () => {},
        downloadItem: async () => {},
        removeDownload() {},
        onSelectSeason() {},
        onUtilityAction() {},
        onSelectCategory() {},
        onSelectComic() {},
        onKeyDown() {},
        renderState() {},
        browseFilters: null,
        comicPicker: null,
      });

      assert.equal(winListeners.get('pagehide')?.size ?? 0, 0, 'bindWorkbenchEvents must not register duplicate pagehide listeners');
      assert.ok((winListeners.get('keydown')?.size ?? 0) === 1);
      assert.ok((winListeners.get('pageshow')?.size ?? 0) === 1);
      assert.ok((docListeners.get('sbc-navigate')?.size ?? 0) === 1);
      assert.ok((docListeners.get('sbc-player-action')?.size ?? 0) === 1);
      assert.ok((docListeners.get('sbc-details-action')?.size ?? 0) === 1);
      assert.ok((docListeners.get('sbc-select-episode')?.size ?? 0) === 1);

      dispose();

      for (const [type, listeners] of docListeners) {
        assert.equal(listeners.size, 0, `expected document listener "${type}" to be removed on dispose`);
      }
      for (const [type, listeners] of winListeners) {
        assert.equal(listeners.size, 0, `expected window listener "${type}" to be removed on dispose`);
      }
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
      Reflect.set(globalThis, 'window', prevWin);
    }
  });
});
