import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createClientRouter,
  createDeviceContext,
  createEventBus,
  createInputManager,
  createOpsSignalsClient,
  createPlaybackEngine,
  createReactiveStore,
  type DownloadEntry,
} from '#src/index.js';
import { asDomDouble } from '#test-harness';
import type { WorkbenchDomElements } from '../appElements.ts';
import { renderWorkbenchState } from '../appRender.ts';
import type { WorkbenchDisplayBridge } from '../displayMatrixBridge.ts';
import { loadWorkbenchRouteRenderer } from '../lazyRouteLoaders.ts';
import { WORKBENCH_ROUTES } from '../routes.ts';
import { SAMPLE_ITEMS } from '../../features/catalog/index.ts';

describe('workbench/appRender', () => {
  it('updates panels, diagnostics, watchlist, and search results for the active route', async () => {
    await loadWorkbenchRouteRenderer('search');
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
    const opsSignals = createOpsSignalsClient({ app: 'test', targetId: 'desktop-web', endpointUrl: null });

    const diagEl = asDomDouble<HTMLElement>({ textContent: '' });
    const searchViewEl = { showVirtualKeyboard: false, query: '', results: [] as unknown[] };
    const downloadsSlotEl = asDomDouble<HTMLElement>({ hidden: true });
    const downloadsPanelEl = asDomDouble<{ downloads: ReadonlyArray<DownloadEntry> }>({ downloads: [] });
    let currentDownloads: ReadonlyArray<DownloadEntry> = [];
    const panelHome = asDomDouble<HTMLElement>({
      dataset: { panel: 'home' },
      hidden: false,
      classList: { toggle() {} },
    });
    const panelSearch = asDomDouble<HTMLElement>({
      dataset: { panel: 'search' },
      hidden: true,
      classList: { toggle() {} },
    });

    const els = asDomDouble<WorkbenchDomElements>({
      panels: [panelHome, panelSearch],
      diagEl,
      searchViewEl,
      downloadsSlotEl,
      downloadsPanelEl,
      navEl: null,
      heroEl: null,
      continueEl: null,
      animeEl: null,
      combatEl: null,
      scifiEl: null,
      noirEl: null,
      docsEl: null,
      musicEl: null,
      browseEl: null,
      browseFiltersEl: null,
      browseScaleEl: null,
      comicPickerEl: null,
      bookReaderEl: null,
      watchlistEl: null,
      watchlistEmptyEl: null,
      profilesEl: null,
      detailsEl: null,
      libraryDetailsEl: null,
      playerHeadingEl: null,
      playerSubEl: null,
      playerSlot: null,
      sourceLauncherEl: null,
      liveTvGuideEl: null,
      settingsEl: null,
      notifEl: null,
      devToolsEl: null,
      layoutInspectorEl: null,
      rolePanelEl: null,
      guidedTourEl: null,
      deviceCapEl: null,
      backendCapEl: null,
      shellEl: null,
    });

    let synced = 0;
    const displayBridge = asDomDouble<WorkbenchDisplayBridge>({
      applyCurrent: () => ({
        mode: 'desktop-standard',
        navChrome: 'top-bar',
        strictBinding: true,
        isOverridden: false,
        overrideSource: 'auto',
        scale01: 0.5,
        containerWidth: 1280,
        containerHeight: 800,
      }),
    });

    renderWorkbenchState({
      els,
      router,
      store,
      eventBus,
      opsSignals,
      displayBridge,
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
      unmountPlayer: () => {},
    });

    assert.equal(panelHome.hidden, true);
    assert.equal(panelSearch.hidden, false);
    assert.ok(searchViewEl.results.length >= 1);
    assert.ok(diagEl.textContent?.includes('"activePanel":"search"'));
    assert.equal(synced, 1);
    assert.equal(downloadsSlotEl.hidden, true);
    assert.equal(downloadsPanelEl.downloads.length, 0);

    currentDownloads = [{
      id: 'feature-001', title: 'Sintel', status: 'completed', progressPct: 100,
      downloadUrl: 'memory://offline/feature-001.mp4', expiresInHours: 72, savedAt: 1,
    }];
    renderWorkbenchState({
      els, router, store, eventBus, opsSignals, displayBridge,
      guidedTour: { completeStep: () => false, dismiss() {}, reopen() {}, getState: () => ({ completedSteps: [], completedCount: 0, totalCount: 3, dismissed: false, allDone: false }) },
      devTools: { sync: () => { synced += 1; }, isOpen: () => false },
      getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player,
      getActiveItems: () => SAMPLE_ITEMS, getActiveBackend: () => null, getActivePlayingItem: () => SAMPLE_ITEMS[0] ?? null,
      getActiveCategory: () => 'all', getActiveScale: () => 0, getActiveComicId: () => '',
      getSearchQuery: () => 'Sintel', getStreamLoaded: () => false,
      getDownloads: () => currentDownloads, getActiveSeasonId: () => undefined,
      ensurePlayerMounted: () => null, unmountPlayer: () => {},
    });
    assert.equal(downloadsSlotEl.hidden, false);
    assert.deepEqual(downloadsPanelEl.downloads.map((entry) => entry.id), ['feature-001']);
  });
});
