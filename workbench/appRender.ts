import {
  applyDeviceTargetPresentation,
  getComponentMemoryStats,
  getDefaultViewportReclaimer,
  type ClientRouter,
  type ClientState,
  type DeviceContext,
  type EventBus,
  type InputManager,
  type OpsSignalsClient,
  type PlaybackEngine,
  type ReactiveStore,
  type SbcVideoPlayer,
  type DownloadEntry,
} from '../src/index.ts';
import type { WorkbenchDomElements } from './appElements.ts';
import type { WorkbenchBackendSnapshot } from './bridges/backendBridge.ts';
import type { WorkbenchDisplayBridge } from './displayMatrixBridge.ts';
import type { GuidedTourController } from './guidedTourBar.ts';
import { syncWorkbenchSideNav } from './panels/workbenchNavRender.ts';
import { resolveWorkbenchRoute } from './routes.ts';
import type { WorkbenchSampleItem } from './sampleItems.ts';
import { selectNotifications, selectWatchlist } from './selectors/storeSelectors.ts';
import type { WorkbenchViewRenderContext } from './views/index.ts';

/** Runtime mutable state passed into `renderWorkbenchState`. */
export interface WorkbenchRenderContext {
  readonly els: WorkbenchDomElements;
  readonly router: ClientRouter;
  readonly store: ReactiveStore<ClientState>;
  readonly eventBus: EventBus;
  readonly opsSignals: OpsSignalsClient;
  readonly displayBridge: WorkbenchDisplayBridge;
  readonly guidedTour: GuidedTourController;
  readonly devTools: { sync(): void; isOpen(): boolean };
  readonly getDeviceContext: () => DeviceContext;
  readonly getInputManager: () => InputManager;
  readonly getPlayer: () => PlaybackEngine;
  readonly getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  readonly getActiveBackend: () => WorkbenchBackendSnapshot | null;
  readonly getActivePlayingItem: () => WorkbenchSampleItem | null;
  readonly getActiveCategory: () => string;
  readonly getActiveScale: () => number;
  readonly getActiveComicId: () => string;
  readonly getSearchQuery: () => string;
  readonly getStreamLoaded: () => boolean;
  readonly getDownloads: () => ReadonlyArray<DownloadEntry>;
  readonly getActiveSeasonId: (itemId: string) => string | undefined;
  readonly ensurePlayerMounted: () => SbcVideoPlayer | null;
  readonly unmountPlayer: () => void;
}

/** Renders the active 1:1 Workbench route panel and syncs shared navigation, notifications, and diagnostics. */
export function renderWorkbenchState(ctx: WorkbenchRenderContext): void {
  const { els, router, store } = ctx;
  const current = router.getCurrent();
  const matchedRoute = resolveWorkbenchRoute(current.path).matched;
  const activePanel = matchedRoute.view;
  const deviceContext = ctx.getDeviceContext();
  const activeItems = ctx.getActiveItems();

  const activeBackend = ctx.getActiveBackend();
  const activePlayingItem = ctx.getActivePlayingItem();
  const pres = applyDeviceTargetPresentation(deviceContext);

  for (const panel of els.panels) {
    const isActive = panel.dataset['panel'] === activePanel;
    panel.classList.toggle('active', isActive);
    panel.hidden = !isActive;
  }

  if (els.deviceCapEl) els.deviceCapEl.textContent = pres.summary;
  if (els.backendCapEl && activeBackend) els.backendCapEl.textContent = activeBackend.capabilitiesSummary;

  if (activePanel !== 'player') ctx.unmountPlayer();
  if (activePanel !== 'open-media') els.sourceLauncherEl?.stop?.();

  const layout = ctx.displayBridge.applyCurrent();
  const savedWatchlist = [...selectWatchlist(store)];
  syncWorkbenchSideNav(
    els.navEl,
    current.path,
    activePlayingItem,
    els.layoutInspectorEl,
    ctx.devTools.isOpen(),
    activeBackend?.profiles[0]?.name || 'Household Profile',
  );

  const viewCtx: WorkbenchViewRenderContext = {
    route: current.path,
    params: current.params,
    els,
    router,
    store,
    eventBus: ctx.eventBus,
    guidedTour: ctx.guidedTour,
    deviceContext,
    inputManager: ctx.getInputManager(),
    player: ctx.getPlayer(),
    activeItems,
    activeBackend,
    activePlayingItem,
    savedWatchlist,
    activeCategory: ctx.getActiveCategory(),
    activeScale: ctx.getActiveScale(),
    activeComicId: ctx.getActiveComicId(),
    searchQuery: ctx.getSearchQuery(),
    streamLoaded: ctx.getStreamLoaded(),
    getActiveSeasonId: ctx.getActiveSeasonId,
    requiresVirtualKeyboard: pres.requiresVirtualKeyboard,
    ensurePlayerMounted: ctx.ensurePlayerMounted,
  };
  matchedRoute.render(viewCtx);

  if (els.notifEl) els.notifEl.notifications = selectNotifications(store);

  const downloads = ctx.getDownloads();
  if (els.downloadsSlotEl) els.downloadsSlotEl.hidden = downloads.length === 0;
  if (els.downloadsPanelEl) els.downloadsPanelEl.downloads = [...downloads];

  const memStats = getComponentMemoryStats();
  const reclaimStats = getDefaultViewportReclaimer().getStats();
  ctx.opsSignals.recordRouteView(current.path);
  ctx.opsSignals.recordMemorySnapshot({ mountedComponents: memStats.mountedCount, reclaimedRegions: reclaimStats.reclaimedCount });

  if (els.diagEl) {
    els.diagEl.textContent = JSON.stringify({
      route: current.path,
      activePanel,
      targetId: deviceContext.targetId,
      layoutMode: layout.mode,
      navChrome: layout.navChrome,
      strictBinding: layout.strictBinding,
      backendId: activeBackend?.backendId ?? 'local',
    });
  }
  ctx.devTools.sync();
}
