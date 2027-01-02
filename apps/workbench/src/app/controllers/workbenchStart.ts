import { STORE_ACTIONS, type OpsSignalsClient } from '@openwebclient/core';
import type { DisposeCallback } from '@build-once-spa/app-boot';
import type { MediaAppBootMounted, MediaAppBootServices } from '@openwebclient/app-kit/app';
import { needsPlaybackEngine, type AppViewId } from '@openwebclient/app-kit/routing';
import { handleShellKeyDown } from '@openwebclient/app-kit/shell/keys';
import { createActionFeedback } from '@openwebclient/ui-chrome/action-feedback';
import type { SbcSearchView } from '@openwebclient/ui-catalog';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { applyDeviceTargetPresentation } from '@openwebclient/ui-tokens/device-presentation';
import type { WorkbenchBackendSnapshot, WorkbenchSampleItem } from '../../shared/index.ts';
import { createDynamicActionElements, createLazyDevToolsProxy, createLazyRuntimeConfigBridge, createLazyTourAndRole, createWorkbenchLazyPlayback } from '../appBootHelpers.ts';
import { mountPlayerInSlot, queryWorkbenchElements } from '../appElements.ts';
import { renderWorkbenchState } from '../appRender.ts';
import { createWorkbenchAccountMenuController } from '../bridges/workbenchAccountMenuBridge.ts';
import { createJellyfinAuthHydrator, createWorkbenchServerSwitcherBridge } from '../bridges/workbenchAuthBridge.ts';
import { clearJellyfinSession, restoreJellyfinSession } from '../bridges/workbenchSessionRestore.ts';
import { createWorkbenchPreferencesProxy } from '../bridges/workbenchPreferencesProxy.ts';
import { resolveWorkbenchRoute } from '../routes.ts';
import { createWorkbenchActions } from '../workbenchActions.ts';
import { handleWorkbenchUtilityAction } from '../workbenchUtilityAction.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Runtime refs shared between `bootWorkbench` lifecycle hooks and `startWorkbench`. */
export interface WorkbenchBootRefs {
  activeBackend: WorkbenchBackendSnapshot | null;
  playerEl: SbcVideoPlayer | null;
  streamLoaded: boolean;
  devTools: ReturnType<typeof createLazyDevToolsProxy> | null;
  player: ReturnType<typeof createWorkbenchLazyPlayback>['proxy'] | null;
}

/** Tier 3 workbench `start` phase wiring actions, lazy DevTools, deep links, and route events. */
export const startWorkbench = async (opts: {
  readonly env: { readonly els: ReturnType<typeof queryWorkbenchElements>; readonly urlQuery: Record<string, string> };
  readonly services: MediaAppBootServices<AppViewId, OpsSignalsClient>;
  readonly mounted: MediaAppBootMounted;
  readonly refs: WorkbenchBootRefs; readonly onDispose: (fn: DisposeCallback) => void; readonly unmountPlayer: () => void;
}): Promise<void> => {
const { env: { els, urlQuery }, services, mounted: { shell, spatialNav }, refs, onDispose, unmountPlayer } = opts;
  const { eventBus, store, router, opsSignals, getDeviceContext, getInputManager, switchDeviceTarget } = services;
  const prefs = createWorkbenchPreferencesProxy(store);
  onDispose(() => { prefs.dispose(); unmountPlayer(); });
  void import('@openwebclient/app-kit/views/watchlist').then((m) => onDispose(m.bindWatchlistPersistence(store)));

  const actionFeedback = createActionFeedback({ statusEl: els.actionStatusEl });
  const playback = createWorkbenchLazyPlayback({ getDeviceContext, eventBus, store, onReady: () => renderState() });
  refs.player = playback.proxy;
  let player = playback.proxy;
  let activeItems: ReadonlyArray<WorkbenchSampleItem> = [], activePlayingItem: WorkbenchSampleItem | null = null, activeCategory = 'all';
  let activeScale = 0, activeComicId = '', searchQuery = (urlQuery['q'] ?? '').trim().slice(0, 256);

  const runtimeCfg = createLazyRuntimeConfigBridge({ store, eventBus, deviceTargetId: getDeviceContext().targetId });
  onDispose(() => runtimeCfg.dispose());
  const displayBridge = shell.displayBridge;
  if (!displayBridge || !spatialNav || !opsSignals) throw new Error('Workbench shell dependencies failed to initialize');

  els.layoutInspectorEl?.attachController(displayBridge.controller, els.shellEl);

  const ensurePlayerMounted = (): SbcVideoPlayer | null => (refs.playerEl = mountPlayerInSlot(els.viewHostEl?.querySelector<HTMLElement>('#player-slot') ?? null, refs.playerEl));
  const actions = createWorkbenchActions({
    router, store, eventBus, feedback: actionFeedback, els: createDynamicActionElements(els.viewHostEl),
    getDeviceContext, getActiveItems: () => activeItems, getActiveBackend: () => refs.activeBackend, setActiveItems: (items) => { activeItems = items; },
    setActiveBackend: (b) => { refs.activeBackend = b; }, setActivePlayingItem: (item) => { activePlayingItem = item; },
    getPlayer: () => player, setStreamLoaded: (loaded) => { refs.streamLoaded = loaded; },
    ensurePlayerMounted, renderState: () => renderState(), syncDevTools: () => devTools.sync(),
  });

  let serverSummary = 'Local Mock';
  const authDeps = {
    store, router, getPlayer: () => player, applyBackendFlavor: actions.applyBackendFlavor,
    onSummaryChange: (s: string) => { serverSummary = s; }, setActiveBackend: (b: WorkbenchBackendSnapshot) => { refs.activeBackend = b; },
    setActiveItems: (items: ReadonlyArray<WorkbenchSampleItem>) => { activeItems = items; }, setActivePlayingItem: (item: WorkbenchSampleItem | null) => { activePlayingItem = item; },
    renderState: () => renderState(),
  };

  const renderServerSwitcher = createWorkbenchServerSwitcherBridge(authDeps);
  const accountMenuCtrl = createWorkbenchAccountMenuController({ router, store, getActiveBackend: () => refs.activeBackend, getServerSummary: () => serverSummary, applyBackendFlavor: actions.applyBackendFlavor, onSignOut: () => { clearJellyfinSession(); return actions.applyBackendFlavor('jellyfin', true); }, onAuthenticated: createJellyfinAuthHydrator(authDeps) });

  const renderState = (): void => renderWorkbenchState({
    els, shell, router, store, eventBus, guidedTour, devTools, getDeviceContext, getInputManager, getPlayer: () => player,
    getActiveItems: () => activeItems, getActiveBackend: () => refs.activeBackend, getActivePlayingItem: () => activePlayingItem,
    getActiveCategory: () => activeCategory, getActiveScale: () => activeScale, getActiveComicId: () => activeComicId,
    getSearchQuery: () => searchQuery, getStreamLoaded: () => refs.streamLoaded, getDownloads: actions.getDownloads,
    getActiveSeasonId: actions.getActiveSeasonId, ensurePlayerMounted, renderServerSwitcher,
    openBackendConnectionFlow: () => { void accountMenuCtrl.openConnectionFlow(); },
  });

  const guidedTour = createLazyTourAndRole({ guidedTourEl: els.guidedTourEl, rolePanelEl: els.rolePanelEl, layoutInspectorEl: els.layoutInspectorEl, onPlayFirstItem: () => { if (activeItems[0]) void actions.playItem(activeItems[0], 'tour'); else router.navigate('/player'); } });
  const onLayoutInspectorChange = (): void => { guidedTour.completeStep('layout'); displayBridge.applyCurrent(); devTools.sync(); };
  document.addEventListener('sbc-layout-inspector-change', onLayoutInspectorChange);
  onDispose(() => document.removeEventListener('sbc-layout-inspector-change', onLayoutInspectorChange));

  const devTools = createLazyDevToolsProxy({
    overlayEl: els.devToolsEl, getDeviceContext, getInputManager, getPlayer: () => player, store,
    getActiveBackend: () => refs.activeBackend, getServerSummary: () => serverSummary, getPendingBackendFlavor: actions.getPendingBackendFlavor,
    displayBridge, opsSignals, applyBackendFlavor: actions.applyBackendFlavor,
    switchDeviceTarget: (targetId) => {
      guidedTour.completeStep('layout');
      const nextCtx = switchDeviceTarget(targetId);
      player = playback.proxy; refs.player = player; void playback.resetForTarget();

      displayBridge.setDeviceContext(nextCtx); runtimeCfg.notifyDeviceTarget(targetId);
      if (activeItems[0]) player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
      store.dispatch(STORE_ACTIONS.NOTIFICATION_PUSH, { message: `Device target: ${applyDeviceTargetPresentation(nextCtx).summary}` }); renderState();
    },
    toggleStrictLayout: (enabled) => { displayBridge.toggleStrict(enabled); renderState(); },
    selectLayoutMode: (mode) => { guidedTour.completeStep('layout'); displayBridge.selectMode(mode); renderState(); },
    selectLayoutScale: (scale01) => { guidedTour.completeStep('layout'); displayBridge.selectScale(scale01); renderState(); },
    spatialNav, router, eventBus, renderState,
  });
  refs.devTools = devTools;

  const syncDeepLink = async (path = router.getCurrent().path): Promise<void> => {
    const resolved = resolveWorkbenchRoute(path);
    if (needsPlaybackEngine(resolved.matched.view)) await playback.ensurePlaybackEngine();
    const q = await prefs.syncDeepLink({ path, activeItems, activePlayingItem, streamLoaded: refs.streamLoaded, playItem: actions.playItem });
    if (resolved.matched.view === 'search' && q) searchQuery = q;
  };

  document.getElementById('workbench-boot-shell')?.remove();
  onDispose(router.start());
  onDispose(router.subscribe((route) => {
    runtimeCfg.notifyLocation(window.location.href);
    const q = resolveWorkbenchRoute(route.path).matched.view === 'search' ? prefs.getSearchQuery(route.path) : null;
    if (q !== null) searchQuery = q;
    renderState();
    void syncDeepLink(route.path);
  }));

  const { bindWorkbenchEvents } = await import('./index.ts');
  onDispose(bindWorkbenchEvents({
    router, store, getPlayer: () => player, getActiveItems: () => activeItems, getActivePlayingItem: () => activePlayingItem,
    getStreamLoaded: () => refs.streamLoaded, getPlayerEl: () => refs.playerEl, feedback: actionFeedback, downloadItem: actions.downloadItem, removeDownload: actions.removeDownload,
    onSelectSeason: actions.selectSeason, setSearchQuery: (q) => { searchQuery = q; }, playItem: actions.playItem,
    resolvePlaybackStream: (item, playOpts) => refs.activeBackend?.resolvePlaybackStream?.(item, playOpts) ?? Promise.resolve(null),
    getDeviceContext, eventBus, renderState, browseFilters: null, browseScale: null, comicPicker: null,
    openDetails: (item) => router.navigate(item.seriesId ? `/details/${encodeURIComponent(item.seriesId)}?nextEpisode=${encodeURIComponent(item.id)}` : `/details/${encodeURIComponent(item.id)}`),
    onUtilityAction: (action) => handleWorkbenchUtilityAction(action, { layoutInspectorEl: els.layoutInspectorEl, devTools, updateTheme: prefs.updateTheme, renderState }),
    onToggleAccountMenu: () => { void accountMenuCtrl.toggleAccountMenu(); }, onDisconnectSession: () => { clearJellyfinSession(); void actions.applyBackendFlavor('jellyfin'); },
    onSelectCategory: (cat) => { activeCategory = cat; renderState(); }, onSelectScale: (scale) => { activeScale = scale; renderState(); }, onSelectComic: (id) => { activeComicId = id; renderState(); },
    onKeyDown: (e) => handleShellKeyDown(e, { getInputManager, spatialNav, router, devTools, getLayoutInspectorEl: () => els.layoutInspectorEl, getNavEl: () => els.navEl, getSearchViewEl: () => els.viewHostEl?.querySelector<SbcSearchView>(SBC_TAGS.SEARCH_VIEW) ?? null }),
  }));

  const requestedFlavor = urlQuery['backend'] || 'jellyfin';
  const restored = requestedFlavor === 'jellyfin' ? await restoreJellyfinSession(authDeps) : false;
  if (!restored) await actions.applyBackendFlavor(requestedFlavor);
  await syncDeepLink();
};
