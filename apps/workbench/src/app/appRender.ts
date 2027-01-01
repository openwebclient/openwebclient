import type { MountedOpenClientShell } from '@openwebclient/app-kit/app';
import { applyDeviceTargetPresentation } from '@openwebclient/ui-tokens/device-presentation';
import type { ClientRouter } from '@build-once-spa/client-router';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { DownloadEntry, PlaybackEngine } from '@openwebclient/media-core';
import type { DeviceContext, InputManager } from '@openwebclient/platform';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import {
  WORKBENCH_DEFAULTS,
  selectNotifications,
  selectWatchlist,
  type GuidedTourController,
  type WorkbenchBackendSnapshot,
  type WorkbenchDomElements,
  type WorkbenchSampleItem,
  type WorkbenchViewRenderContext,
} from '../shared/index.ts';
import { resolveWorkbenchRoute } from './routes.ts';

/** Runtime mutable state passed into `renderWorkbenchState`. */
export interface WorkbenchRenderContext {
  readonly els: WorkbenchDomElements;
  readonly shell: MountedOpenClientShell<WorkbenchViewRenderContext>;
  readonly router: ClientRouter;
  readonly store: ReactiveStore<ClientState>;
  readonly eventBus: EventBus;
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
  readonly renderServerSwitcher?: ((host: HTMLElement) => void) | null;
  readonly openBackendConnectionFlow?: (() => void) | null;
}

/** Renders the active Workbench view into `#openclient-view-host` and syncs shell diagnostics. */
let lastScrolledRoute: string | null = null;

export const renderWorkbenchState = (ctx: WorkbenchRenderContext): void => {
  const { els, router, store } = ctx;
  const current = router.getCurrent();
  const activePanel = resolveWorkbenchRoute(current.path).matched.view;

  if (lastScrolledRoute !== current.path) {
    lastScrolledRoute = current.path;
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }

  const deviceContext = ctx.getDeviceContext();
  const activeBackend = ctx.getActiveBackend();
  const activePlayingItem = ctx.getActivePlayingItem();
  const deviceCap = applyDeviceTargetPresentation(deviceContext);

  if (els.deviceCapEl) els.deviceCapEl.textContent = deviceCap.summary;
  if (els.backendCapEl && activeBackend) els.backendCapEl.textContent = activeBackend.capabilitiesSummary;

  const viewCtx: WorkbenchViewRenderContext = {
    view: activePanel,
    route: current.path,
    params: current.params,
    viewHost: els.viewHostEl,
    els,
    router,
    store,
    eventBus: ctx.eventBus,
    guidedTour: ctx.guidedTour,
    deviceContext,
    inputManager: ctx.getInputManager(),
    player: ctx.getPlayer(),
    activeItems: ctx.getActiveItems(),
    activeBackend,
    activePlayingItem,
    savedWatchlist: [...selectWatchlist(store)],
    activeCategory: ctx.getActiveCategory(),
    activeScale: ctx.getActiveScale(),
    activeComicId: ctx.getActiveComicId(),
    searchQuery: ctx.getSearchQuery(),
    streamLoaded: ctx.getStreamLoaded(),
    getActiveSeasonId: ctx.getActiveSeasonId,
    requiresVirtualKeyboard: deviceCap.requiresVirtualKeyboard,
    ensurePlayerMounted: ctx.ensurePlayerMounted,
    renderServerSwitcher: ctx.renderServerSwitcher ?? null,
    openBackendConnectionFlow: ctx.openBackendConnectionFlow ?? null,
  };

  void ctx.shell.renderRoute({
    view: activePanel,
    route: current.path,
    ctx: viewCtx,
    isLivePlayback: Boolean(activePlayingItem?.isLive),
  });

  if (els.notifEl) els.notifEl.notifications = selectNotifications(store);
  const downloads = ctx.getDownloads();
  if (els.downloadsSlotEl) els.downloadsSlotEl.hidden = downloads.length === 0;
  if (els.downloadsPanelEl) els.downloadsPanelEl.downloads = [...downloads];

  const layout = ctx.shell.displayBridge?.applyCurrent();
  if (els.diagEl) {
    els.diagEl.textContent = JSON.stringify({
      route: current.path,
      activePanel,
      targetId: deviceContext.targetId,
      layoutMode: layout?.mode ?? 'desktop',
      navChrome: layout?.navChrome ?? 'top-bar',
      strictBinding: layout?.strictBinding ?? true,
      backendId: activeBackend?.backendId ?? WORKBENCH_DEFAULTS.storageScope,
    });
  }
  ctx.devTools.sync();
};
