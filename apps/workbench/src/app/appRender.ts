import { areComponentsLoadedForView, ensureComponentsForView } from '#src/components/lazyRegistry.js';
import type { ClientRouter } from '@build-once-spa/client-router';
import { getDefaultViewportReclaimer, type ClientState, type EventBus, type OpsSignalsClient, type ReactiveStore } from '@openwebclient/core';
import type { DownloadEntry, PlaybackEngine } from '@openwebclient/media-core';
import type { DeviceContext, InputManager } from '@openwebclient/platform';
import { getComponentMemoryStats } from '@openwebclient/ui-kit/dom-utils';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { isSharedRouteId, syncRouteViewLayout } from '@openwebclient/app-kit/views';
import { applyDeviceTargetPresentation } from '@openwebclient/ui-tokens';
import {
  selectNotifications, selectWatchlist, type GuidedTourController, type WorkbenchBackendSnapshot,
  type WorkbenchDomElements, type WorkbenchSampleItem, type WorkbenchViewRenderContext,
} from '../shared/index.ts';
import type { WorkbenchDisplayBridge } from './displayMatrixBridge.ts';
import { getCachedWorkbenchRouteRenderer, loadWorkbenchRouteRenderer } from './lazyRouteLoaders.ts';
import { resolveWorkbenchRoute } from './routes.ts';
import { syncWorkbenchSideNav } from './workbenchNavRender.ts';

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
  readonly renderServerSwitcher?: ((host: HTMLElement) => void) | null;
}

/** Renders the active 1:1 Workbench route panel and syncs shared navigation, notifications, and diagnostics. */
export const renderWorkbenchState = (ctx: WorkbenchRenderContext): void => {
  const { els, router, store } = ctx;
  const current = router.getCurrent();
  const matchedRoute = resolveWorkbenchRoute(current.path).matched;
  const activePanel = matchedRoute.view;
  const routeChunkTask = ensureComponentsForView(activePanel);

  const deviceContext = ctx.getDeviceContext();
  const activeItems = ctx.getActiveItems();
  const activeBackend = ctx.getActiveBackend();
  const activePlayingItem = ctx.getActivePlayingItem();

  if (isSharedRouteId(activePanel)) {
    syncRouteViewLayout(
      typeof document !== 'undefined' ? document.getElementById('main-content') : null,
      activePanel,
      els.panels,
    );
  } else {
    for (const p of els.panels) {
      p.classList.toggle('active', p.dataset['panel'] === activePanel);
      p.hidden = p.dataset['panel'] !== activePanel;
    }
  }

  const deviceCap = applyDeviceTargetPresentation(deviceContext);
  if (els.deviceCapEl) els.deviceCapEl.textContent = deviceCap.summary;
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
    requiresVirtualKeyboard: deviceCap.requiresVirtualKeyboard,
    ensurePlayerMounted: ctx.ensurePlayerMounted,
    renderServerSwitcher: ctx.renderServerSwitcher ?? null,
  };
  const cachedRenderer = matchedRoute.render ?? getCachedWorkbenchRouteRenderer(activePanel);
  if (areComponentsLoadedForView(activePanel) && cachedRenderer) {
    cachedRenderer(viewCtx);
  } else {
    void Promise.all([routeChunkTask, loadWorkbenchRouteRenderer(activePanel)]).then(([, renderView]) => {
      if (router.getCurrent().path === current.path) renderView(viewCtx);
    });
  }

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
};
