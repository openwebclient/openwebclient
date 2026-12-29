import { createClientRouter, parseQuery } from '@build-once-spa/client-router';
import { mountOpenClientShell } from '@openwebclient/app-kit/app';
import { needsPlaybackEngine } from '@openwebclient/app-kit/routing';
import { createAppOpsSignalsClient } from '@openwebclient/app-kit/shell/ops';
import { handleShellKeyDown } from '@openwebclient/app-kit/shell/keys';
import { createEventBus } from '@openwebclient/core/eventBus';
import { getDefaultViewportReclaimer } from '@openwebclient/core/memory';
import { createReactiveStore } from '@openwebclient/core/store/index';
import { createDeviceContext } from '@openwebclient/platform/deviceContext';
import { bindInputModalityDom, createInputManager } from '@openwebclient/platform/input';
import { createSpatialDomNavigator } from '@openwebclient/platform/spatialDomNavigator';
import { getComponentMemoryStats } from '@openwebclient/ui-kit/dom-utils';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { applyDeviceTargetPresentation } from '@openwebclient/ui-tokens/device-presentation';
import { applyDisplayTheme, DEFAULT_DISPLAY_THEME_STORAGE_KEY, resolveInitialTheme } from '@openwebclient/ui-tokens/display-theme';
import { areComponentsLoadedForView, ensureComponentsForView, registerComponentGroup } from '#src/components/lazyRegistry.js';
import { createActionFeedback } from '@openwebclient/ui-chrome/action-feedback';
import type { SbcSearchView } from '@openwebclient/ui-catalog';
import type { SbcSourceLauncher } from '@openwebclient/ui-player-chrome';
import type { WorkbenchBackendSnapshot, WorkbenchSampleItem } from '../shared/index.ts';
import { createDynamicActionElements, createLazyDevToolsProxy, createLazyRuntimeConfigBridge, createLazyTourAndRole, createWorkbenchLazyPlayback, loadWorkbenchGlossary } from './appBootHelpers.ts';
import { mountPlayerInSlot, queryWorkbenchElements, unmountPlayerFromSlot } from './appElements.ts';
import { renderWorkbenchState } from './appRender.ts';
import { resolveWorkbenchRoute, WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES } from './routes.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { workbenchViewRegistry } from './viewRegistry.ts';
import { createWorkbenchActions } from './workbenchActions.ts';
/** Initializes and mounts the OpenClient Component Workbench SPA in browser environments. */
export const bootWorkbench = async (): Promise<void> => {
  await registerComponentGroup('shell');
  loadWorkbenchGlossary();
  initWorkbenchTheme();

  const els = queryWorkbenchElements();
  const urlQuery = parseQuery(window.location.search);
  const eventBus = createEventBus(), store = createReactiveStore({ eventBus });
  const lazyPrefsPromise = import('./bridges/lazyPreferencesAndDeepLink.ts').then((m) => m.initLazyWorkbenchPreferences(store));
  let prefsHandle: Awaited<typeof lazyPrefsPromise> | null = null;
  void lazyPrefsPromise.then((h) => { prefsHandle = h; });

  let stopWatchlistPersistence = (): void => {};
  void import('@openwebclient/app-kit/views/watchlist').then((m) => { stopWatchlistPersistence = m.bindWatchlistPersistence(store); });
  const actionFeedback = createActionFeedback({ statusEl: els.actionStatusEl });
  let deviceContext = createDeviceContext({ targetId: urlQuery['target'] || 'desktop-web' });
  let inputManager = createInputManager({ eventBus, deviceContext });

  const playback = createWorkbenchLazyPlayback({ getDeviceContext: () => deviceContext, eventBus, store, onReady: () => renderState() });
  let player = playback.proxy;
  let activeItems: ReadonlyArray<WorkbenchSampleItem> = [], activeBackend: WorkbenchBackendSnapshot | null = null, activePlayingItem: WorkbenchSampleItem | null = null, activeCategory = 'all';

  let activeScale = 0, activeComicId = '', streamLoaded = false, searchQuery = (urlQuery['q'] ?? '').trim().slice(0, 256);
  let playerEl: SbcVideoPlayer | null = null;

  const router = createClientRouter({ eventBus, routes: WORKBENCH_ROUTES }), spatialNav = createSpatialDomNavigator({ rootContainer: els.shellEl, eventBus });
  const runtimeCfg = createLazyRuntimeConfigBridge({ store, eventBus, deviceTargetId: deviceContext.targetId });
  const { opsSignals } = createAppOpsSignalsClient({ app: 'openclient-workbench', targetId: deviceContext.targetId, getMountedCount: () => getComponentMemoryStats().mountedCount, getReclaimedCount: () => getDefaultViewportReclaimer().getStats().reclaimedCount });
  let cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });

  const unmountPlayer = (): void => { playerEl = unmountPlayerFromSlot(els.viewHostEl?.querySelector<HTMLElement>('#player-slot') ?? null, playerEl); streamLoaded = false; player.pause?.(); };
  const ensurePlayerMounted = (): SbcVideoPlayer | null => { playerEl = mountPlayerInSlot(els.viewHostEl?.querySelector<HTMLElement>('#player-slot') ?? null, playerEl); return playerEl; };

  const shell = mountOpenClientShell({
    viewHostEl: els.viewHostEl, mainEl: els.mainEl, shellEl: els.shellEl, navEl: els.navEl,
    navItems: WORKBENCH_NAV_ITEMS, routes: WORKBENCH_ROUTES, viewRegistry: workbenchViewRegistry,
    ensureComponentsForView, areComponentsLoadedForView, getDeviceContext: () => deviceContext, onDisplaySync: () => devTools.sync(), opsSignals,
    getMountedCount: () => getComponentMemoryStats().mountedCount, getReclaimedCount: () => getDefaultViewportReclaimer().getStats().reclaimedCount,
    onLeaveView: (prev) => { if (prev === 'player') unmountPlayer(); if (prev === 'open-media') els.viewHostEl?.querySelector<SbcSourceLauncher>('sbc-source-launcher')?.stop?.(); },
    onUtilityState: () => {
      const t = document.documentElement.getAttribute('data-theme');
      return { themeMode: t === 'light' || t === 'dark' ? t : resolveInitialTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY), inspectorOpen: Boolean(els.layoutInspectorEl?.open), devToolsOpen: devTools.isOpen(), profileName: activeBackend?.profiles[0]?.name || 'Household Profile' };
    },
  });
  const displayBridge = shell.displayBridge;
  if (displayBridge) els.layoutInspectorEl?.attachController(displayBridge.controller, els.shellEl);

  const actions = createWorkbenchActions({
    router, store, eventBus, feedback: actionFeedback, els: createDynamicActionElements(els.viewHostEl),
    getDeviceContext: () => deviceContext, getActiveItems: () => activeItems, setActiveItems: (items) => { activeItems = items; },
    setActiveBackend: (b) => { activeBackend = b; }, setActivePlayingItem: (item) => { activePlayingItem = item; },
    getPlayer: () => player, setStreamLoaded: (loaded) => { streamLoaded = loaded; },
    ensurePlayerMounted, renderState: () => renderState(), syncDevTools: () => devTools.sync(),
  });

  let serverSummary = 'Local Mock';
  const renderServerSwitcher = (host: HTMLElement): void => {
    void import('./bridges/lazyServerSwitcher.ts').then(({ createLazyServerSwitcher }) => createLazyServerSwitcher({ store, applyBackendFlavor: actions.applyBackendFlavor, onSummaryChange: (s) => { serverSummary = s; }, renderState: () => renderState() })(host));
  };
  const renderState = (): void => renderWorkbenchState({
    els, shell, router, store, eventBus, guidedTour, devTools, getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player,
    getActiveItems: () => activeItems, getActiveBackend: () => activeBackend, getActivePlayingItem: () => activePlayingItem,
    getActiveCategory: () => activeCategory, getActiveScale: () => activeScale, getActiveComicId: () => activeComicId,
    getSearchQuery: () => searchQuery, getStreamLoaded: () => streamLoaded, getDownloads: actions.getDownloads,
    getActiveSeasonId: actions.getActiveSeasonId, ensurePlayerMounted, renderServerSwitcher,
  });

  const guidedTour = createLazyTourAndRole({ guidedTourEl: els.guidedTourEl, rolePanelEl: els.rolePanelEl, layoutInspectorEl: els.layoutInspectorEl, onPlayFirstItem: () => { if (activeItems[0]) void actions.playItem(activeItems[0], 'tour'); else router.navigate('/player'); } });
  document.addEventListener('sbc-layout-inspector-change', () => { guidedTour.completeStep('layout'); displayBridge?.applyCurrent(); devTools.sync(); });

  const switchDeviceTarget = (targetId: string): void => {
    guidedTour.completeStep('layout'); cleanupModality();
    deviceContext = createDeviceContext({ targetId }); inputManager = createInputManager({ eventBus, deviceContext });

    cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });
    player = playback.proxy; void playback.resetForTarget(); displayBridge?.setDeviceContext(deviceContext); runtimeCfg.notifyDeviceTarget(targetId);

    if (activeItems[0]) player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
    store.dispatch('NOTIFICATION/PUSH', { message: `Device target: ${applyDeviceTargetPresentation(deviceContext).summary}` }); renderState();
  };

  if (!displayBridge) throw new Error('Display Matrix bridge failed to initialize');
  const devTools = createLazyDevToolsProxy({
    overlayEl: els.devToolsEl, getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player,
    store, getActiveBackend: () => activeBackend, getServerSummary: () => serverSummary, getPendingBackendFlavor: actions.getPendingBackendFlavor,
    displayBridge, opsSignals, applyBackendFlavor: actions.applyBackendFlavor, switchDeviceTarget,
    toggleStrictLayout: (enabled) => { displayBridge.toggleStrict(enabled); renderState(); },
    selectLayoutMode: (mode) => { guidedTour.completeStep('layout'); displayBridge.selectMode(mode); renderState(); },
    selectLayoutScale: (scale01) => { guidedTour.completeStep('layout'); displayBridge.selectScale(scale01); },
    spatialNav, router, eventBus, renderState,
  });

  const syncDeepLink = async (path = router.getCurrent().path): Promise<void> => {
    const resolved = resolveWorkbenchRoute(path);
    if (needsPlaybackEngine(resolved.matched.view)) await playback.ensurePlaybackEngine();
    const handle = prefsHandle ?? (await lazyPrefsPromise);
    if (resolved.matched.view === 'search') {
      const q = handle.getSearchQuery(path);
      if (q) searchQuery = q;
    }
    await handle.syncDeepLink({ path, activeItems, activePlayingItem, streamLoaded, playItem: actions.playItem });
  };

  const initialView = resolveWorkbenchRoute(router.resolveCurrent().path).matched.view;
  await Promise.all([ensureComponentsForView(initialView), workbenchViewRegistry.load(initialView), ...(needsPlaybackEngine(initialView) ? [playback.ensurePlaybackEngine()] : [])]);
  document.getElementById('workbench-boot-shell')?.remove();

  router.start();
  router.subscribe((route) => {
    runtimeCfg.notifyLocation(window.location.href);
    if (prefsHandle && resolveWorkbenchRoute(route.path).matched.view === 'search') {
      searchQuery = prefsHandle.getSearchQuery(route.path);
    }
    renderState();
    void syncDeepLink(route.path);
  });

  const { bindWorkbenchEvents } = await import('./controllers/index.ts');
  bindWorkbenchEvents({
    router, store, getPlayer: () => player, getActiveItems: () => activeItems, getActivePlayingItem: () => activePlayingItem,
    getStreamLoaded: () => streamLoaded, getPlayerEl: () => playerEl, feedback: actionFeedback, downloadItem: actions.downloadItem, removeDownload: actions.removeDownload,
    onSelectSeason: actions.selectSeason, setSearchQuery: (q) => { searchQuery = q; }, playItem: actions.playItem,
    renderState, browseFilters: null, browseScale: null, comicPicker: null, openDetails: (item) => { router.navigate(`/details/${item.id}`); },
    onUtilityAction: (action) => {
      if (action === 'toggle-theme') {
        const nextTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyDisplayTheme(nextTheme, DEFAULT_DISPLAY_THEME_STORAGE_KEY);
        void lazyPrefsPromise.then((h) => h.updateTheme(nextTheme));
        renderState();
      }
      else if (action === 'toggle-inspector' && els.layoutInspectorEl) { if (devTools.isOpen()) devTools.close(); els.layoutInspectorEl.open = !els.layoutInspectorEl.open; renderState(); }
      else if (action === 'toggle-devtools') { if (els.layoutInspectorEl?.open) els.layoutInspectorEl.open = false; devTools.toggle(); renderState(); }
    },
    onSelectCategory: (cat) => { activeCategory = cat; renderState(); }, onSelectScale: (scale) => { activeScale = scale; renderState(); }, onSelectComic: (id) => { activeComicId = id; renderState(); },
    onKeyDown: (e) => handleShellKeyDown(e, { getInputManager: () => inputManager, spatialNav, router, devTools, getLayoutInspectorEl: () => els.layoutInspectorEl, getNavEl: () => els.navEl, getSearchViewEl: () => els.viewHostEl?.querySelector<SbcSearchView>('sbc-search-view') ?? null }),
    onPageHide: () => { prefsHandle?.dispose(); stopWatchlistPersistence(); cleanupModality(); runtimeCfg.dispose(); shell.unmount(); unmountPlayer(); },
  });

  await actions.applyBackendFlavor(urlQuery['backend'] || 'jellyfin');
  await syncDeepLink();
};
