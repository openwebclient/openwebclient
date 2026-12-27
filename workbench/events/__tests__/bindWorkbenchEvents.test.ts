import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createClientRouter,
  createDeviceContext,
  createEventBus,
  createPlaybackEngine,
  createReactiveStore,
} from '#src/index.js';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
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

      bindWorkbenchEvents({
        router,
        store,
        getPlayer: () => player,
        getActiveItems: () => SAMPLE_ITEMS,
        getStreamLoaded: () => false,
        setSearchQuery: (q) => { searchQ = q; },
        openDetails() {},
        playItem: async () => {},
        onUtilityAction: (a) => utilActions.push(a),
        onSelectCategory() {},
        onSelectComic() {},
        onKeyDown() {},
        onPageHide() {},
        renderState: () => { renders += 1; },
        browseFilters: null,
        comicPicker: null,
      });

      docListeners.get('sbc-navigate')?.(new CustomEvent('sbc-navigate', { detail: { path: '/browse' } }));
      assert.equal(router.getCurrent().path, '/browse');

      docListeners.get('sbc-nav-utility')?.(new CustomEvent('sbc-nav-utility', { detail: { action: 'toggle-theme' } }));
      assert.deepEqual(utilActions, ['toggle-theme']);

      docListeners.get('sbc-search')?.(new CustomEvent('sbc-search', { detail: { query: 'cosmos' } }));
      assert.equal(searchQ, 'cosmos');
      assert.ok(renders >= 2);
      assert.ok(winListeners.has('keydown'));
      assert.ok(winListeners.has('pagehide'));
      assert.ok(winListeners.has('pageshow'));
      const rendersBeforePageShow = renders;
      winListeners.get('pageshow')?.(new Event('pageshow'));
      assert.equal(renders, rendersBeforePageShow + 1);
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
      Reflect.set(globalThis, 'window', prevWin);
    }
  });
});
