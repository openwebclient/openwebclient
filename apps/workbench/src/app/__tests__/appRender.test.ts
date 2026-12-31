import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mountOpenClientShell } from '@openwebclient/app-kit/app';
import { createClientRouter, createEventBus, createReactiveStore } from '@openwebclient/core';
import { createDeviceContext, createInputManager } from '@openwebclient/platform';
import { createPlaybackEngine, type DownloadEntry } from '@openwebclient/media-core';
import { asDomDouble } from '#test-harness';
import type { WorkbenchDomElements } from '../appElements.ts';
import { renderWorkbenchState } from '../appRender.ts';
import { WORKBENCH_ROUTES } from '../routes.ts';
import { workbenchViewRegistry } from '../viewRegistry.ts';
import { SAMPLE_ITEMS } from '../../features/catalog/index.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

describe('workbench/appRender', () => {
  it('updates dynamic viewHost, diagnostics, and downloads for the active route', async () => {
    await workbenchViewRegistry.load('search');
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
    const inputManager = createInputManager({ eventBus, deviceContext });
    const player = createPlaybackEngine({ deviceContext, eventBus, store });
    const router = createClientRouter({
      eventBus,
      routes: WORKBENCH_ROUTES,
      runtimeGlobal: { location: { protocol: 'https:', pathname: '/search', search: '' } },
    });
    router.navigate('/search');

    const diagEl = asDomDouble<HTMLElement>({ textContent: '' });
    const downloadsSlotEl = asDomDouble<HTMLElement>({ hidden: true });
    const downloadsPanelEl = asDomDouble<{ downloads: ReadonlyArray<DownloadEntry> }>({ downloads: [] });
    let currentDownloads: ReadonlyArray<DownloadEntry> = [];
    const viewHostAttrs: Record<string, string> = {};
    const searchViewMock = { query: '', showVirtualKeyboard: false, results: [] as unknown[] };
    const viewHostEl = asDomDouble<HTMLElement>({
      children: [],
      setAttribute: (k: string, v: string) => { viewHostAttrs[k] = v; },
      querySelector: (sel: string) => (sel === '#search-view' || sel === SBC_TAGS.SEARCH_VIEW ? searchViewMock : null),
      appendChild: (c: unknown) => c,
    });

    const els = asDomDouble<WorkbenchDomElements>({
      viewHostEl, mainEl: null, shellEl: null, navEl: null,
      diagEl, downloadsSlotEl, downloadsPanelEl,
      notifEl: null, devToolsEl: null, layoutInspectorEl: null,
      rolePanelEl: null, guidedTourEl: null, actionStatusEl: null,
      deviceCapEl: null, backendCapEl: null,
    });

    const shell = mountOpenClientShell({
      viewHostEl,
      routes: WORKBENCH_ROUTES,
    });

    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', {
      createElement: () => ({ id: '', className: '', innerHTML: '', textContent: '', setAttribute() {}, appendChild(c: unknown) { return c; }, querySelector: () => null }),
      getElementById: () => null,
      querySelector: () => null,
    });
    try {
      let synced = 0;
      renderWorkbenchState({
        els, shell, router, store, eventBus,
        guidedTour: { completeStep: () => false, dismiss() {}, reopen() {}, getState: () => ({ completedSteps: [], completedCount: 0, totalCount: 3, dismissed: false, allDone: false }) },
        devTools: { sync: () => { synced += 1; }, isOpen: () => false },
        getDeviceContext: () => deviceContext,
        getInputManager: () => inputManager,
        getPlayer: () => player,
        getActiveItems: () => SAMPLE_ITEMS,
        getActiveBackend: () => null,
        getActivePlayingItem: () => SAMPLE_ITEMS[0] ?? null,
        getActiveCategory: () => 'all',
        getActiveScale: () => 0,
        getActiveComicId: () => '',
        getSearchQuery: () => 'Sintel',
        getStreamLoaded: () => false,
        getDownloads: () => currentDownloads,
        getActiveSeasonId: () => undefined,
        ensurePlayerMounted: () => null,
      });

      assert.equal(viewHostAttrs['data-panel'], 'search');
      assert.ok(diagEl.textContent?.includes('"activePanel":"search"'));
      assert.equal(synced, 1);
      assert.equal(downloadsSlotEl.hidden, true);
      assert.equal(downloadsPanelEl.downloads.length, 0);

      currentDownloads = [{
        id: 'feature-001', title: 'Sintel', status: 'completed', progressPct: 100,
        downloadUrl: 'memory://offline/feature-001.mp4', expiresInHours: 72, savedAt: 1,
      }];
      renderWorkbenchState({
        els, shell, router, store, eventBus,
        guidedTour: { completeStep: () => false, dismiss() {}, reopen() {}, getState: () => ({ completedSteps: [], completedCount: 0, totalCount: 3, dismissed: false, allDone: false }) },
        devTools: { sync: () => { synced += 1; }, isOpen: () => false },
        getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player,
        getActiveItems: () => SAMPLE_ITEMS, getActiveBackend: () => null, getActivePlayingItem: () => SAMPLE_ITEMS[0] ?? null,
        getActiveCategory: () => 'all', getActiveScale: () => 0, getActiveComicId: () => '',
        getSearchQuery: () => 'Sintel', getStreamLoaded: () => false,
        getDownloads: () => currentDownloads, getActiveSeasonId: () => undefined,
        ensurePlayerMounted: () => null,
      });
      assert.equal(downloadsSlotEl.hidden, false);
      assert.deepEqual(downloadsPanelEl.downloads.map((entry) => entry.id), ['feature-001']);
      await new Promise((resolve) => setTimeout(resolve, 10));
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
