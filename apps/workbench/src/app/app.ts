import { createClientRouter, parseQuery } from '@build-once-spa/client-router';
import { createEventBus, createReactiveStore } from '@openwebclient/core';
import { bindInputModalityDom, createDeviceContext, createInputManager, createSpatialDomNavigator } from '@openwebclient/platform';
import { applyDeviceTargetPresentation, applyDisplayTheme, DEFAULT_DISPLAY_THEME_STORAGE_KEY } from '@openwebclient/ui-tokens';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { ensureComponentsForView, registerComponentGroup } from '#src/components/lazyRegistry.js';
import { handleWorkbenchKeyDown } from '../components/workbenchKeyHandler.ts';
import { createWorkbenchActionFeedback, type WorkbenchBackendSnapshot, type WorkbenchSampleItem } from '../shared/index.ts';
import { mountPlayerInSlot, queryWorkbenchElements, unmountPlayerFromSlot } from './appElements.ts';
import { renderWorkbenchState } from './appRender.ts';
import { bindWorkbenchEvents } from './controllers/index.ts';
import { createWorkbenchDisplayBridge } from './displayMatrixBridge.ts';
import { createLazyDevToolsBridge } from './bridges/lazyDevToolsBridge.ts';
import { createLazyPlaybackController } from './bridges/lazyPlaybackBridge.ts';
import { loadWorkbenchRouteRenderer } from './lazyRouteLoaders.ts';
import { createLazyServerSwitcher } from './bridges/lazyServerSwitcher.ts';
import { syncPlayerDeepLink } from './playerDeepLink.ts';
import { resolveWorkbenchRoute, WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES } from './routes.ts';
import { createWorkbenchTelemetryBridge } from './bridges/runtimeTelemetryBridge.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { createWorkbenchActions } from './workbenchActions.ts';
import { initWorkbenchTourAndRole } from './workbenchTourAndRole.ts';

/** Initializes and mounts the OpenClient Component Workbench SPA in browser environments. */
export const bootWorkbench = async (): Promise<void> => {
await registerComponentGroup('shell');
void Promise.all([import('@openwebclient/ui-chrome/glossary'), import('../shared/data/workbenchGlossary.ts')]).then(
  ([{ bindGlossaryTooltips, registerGlossaryDictionary }, { WORKBENCH_GLOSSARY }]) => {
    registerGlossaryDictionary(WORKBENCH_GLOSSARY);
    bindGlossaryTooltips(document.getElementById('main-content'), WORKBENCH_GLOSSARY);
  },
);
initWorkbenchTheme();

const els = queryWorkbenchElements();
const urlQuery = parseQuery(window.location.search);
const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });

let stopWatchlistPersistence = (): void => {};
void import('@openwebclient/app-kit/views/watchlist').then((m) => { stopWatchlistPersistence = m.bindWatchlistPersistence(store); });
const actionFeedback = createWorkbenchActionFeedback({ statusEl: els.actionStatusEl });

let deviceContext = createDeviceContext({ targetId: urlQuery['target'] || 'desktop-web' });
let inputManager = createInputManager({ eventBus, deviceContext });
const playback = createLazyPlaybackController({ getDeviceContext: () => deviceContext, eventBus, store, onReady: () => renderState() });
let player = playback.proxy;

let activeItems: ReadonlyArray<WorkbenchSampleItem> = [];
let activeBackend: WorkbenchBackendSnapshot | null = null;
let activePlayingItem: WorkbenchSampleItem | null = null;
let activeCategory = 'all';
let activeScale = 0;

let activeComicId = '';
let playerEl: SbcVideoPlayer | null = null;
let streamLoaded = false;
let searchQuery = '';

const router = createClientRouter({ eventBus, routes: WORKBENCH_ROUTES });
const spatialNav = createSpatialDomNavigator({ rootContainer: els.shellEl, eventBus });
const telemetryBridge = createWorkbenchTelemetryBridge(store, eventBus, deviceContext.targetId);
const { opsSignals } = telemetryBridge;
let cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });
if (els.navEl) els.navEl.items = [...WORKBENCH_NAV_ITEMS];

const displayBridge = createWorkbenchDisplayBridge({ shellEl: els.shellEl, navEl: els.navEl, getDeviceContext: () => deviceContext, onSync: () => devTools.sync() });
els.layoutInspectorEl?.attachController(displayBridge.controller, els.shellEl);

const unmountPlayer = (): void => { playerEl = unmountPlayerFromSlot(els.playerSlot, playerEl); streamLoaded = false; player.pause?.(); };
const ensurePlayerMounted = (): SbcVideoPlayer | null => { playerEl = mountPlayerInSlot(els.playerSlot, playerEl); return playerEl; };

const actions = createWorkbenchActions({
  router, store, eventBus, feedback: actionFeedback, els,
  getDeviceContext: () => deviceContext, getActiveItems: () => activeItems,
  setActiveItems: (items) => { activeItems = items; }, setActiveBackend: (backend) => { activeBackend = backend; },
  setActivePlayingItem: (item) => { activePlayingItem = item; }, getPlayer: () => player,
  setStreamLoaded: (loaded) => { streamLoaded = loaded; }, ensurePlayerMounted,
  renderState: () => renderState(), syncDevTools: () => devTools.sync(),
});

let serverSummary = 'Local Mock';
const renderServerSwitcher = createLazyServerSwitcher({ store, applyBackendFlavor: actions.applyBackendFlavor, onSummaryChange: (s) => { serverSummary = s; }, renderState: () => renderState() });
const renderState = (): void => renderWorkbenchState({ els, router, store, eventBus, opsSignals, displayBridge, guidedTour, devTools, getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player, getActiveItems: () => activeItems, getActiveBackend: () => activeBackend, getActivePlayingItem: () => activePlayingItem, getActiveCategory: () => activeCategory, getActiveScale: () => activeScale, getActiveComicId: () => activeComicId, getSearchQuery: () => searchQuery, getStreamLoaded: () => streamLoaded, getDownloads: actions.getDownloads, getActiveSeasonId: actions.getActiveSeasonId, ensurePlayerMounted, unmountPlayer, renderServerSwitcher });

const guidedTour = initWorkbenchTourAndRole({ guidedTourEl: els.guidedTourEl, rolePanelEl: els.rolePanelEl, layoutInspectorEl: els.layoutInspectorEl, onPlayFirstItem: () => { if (activeItems[0]) void actions.playItem(activeItems[0], 'tour'); else { router.navigate('/player'); renderState(); } } });
document.addEventListener('sbc-layout-inspector-change', () => { guidedTour.completeStep('layout'); displayBridge.applyCurrent(); devTools.sync(); });

const switchDeviceTarget = (targetId: string): void => {
  guidedTour.completeStep('layout'); cleanupModality();
  deviceContext = createDeviceContext({ targetId }); inputManager = createInputManager({ eventBus, deviceContext });
  cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });

  player = playback.proxy; void playback.resetForTarget(); displayBridge.setDeviceContext(deviceContext);
  telemetryBridge.notifyDeviceTarget(targetId);

  if (activeItems[0]) player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
  store.dispatch('NOTIFICATION/PUSH', { message: `Device target: ${applyDeviceTargetPresentation(deviceContext).summary}` }); renderState();
};

const devTools = createLazyDevToolsBridge({
  overlayEl: els.devToolsEl, getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player,
  store, getActiveBackend: () => activeBackend, getServerSummary: () => serverSummary,
  getPendingBackendFlavor: actions.getPendingBackendFlavor, displayBridge, opsSignals,
  applyBackendFlavor: actions.applyBackendFlavor, switchDeviceTarget,
  toggleStrictLayout: (enabled) => { displayBridge.toggleStrict(enabled); renderState(); },
  selectLayoutMode: (mode) => { guidedTour.completeStep('layout'); displayBridge.selectMode(mode); renderState(); },
  selectLayoutScale: (scale01) => { guidedTour.completeStep('layout'); displayBridge.selectScale(scale01); },
  spatialNav, router, eventBus, renderState,
});

const needsPlayback = (v: string | undefined): boolean => v === 'player' || v === 'live-tv' || v === 'open-media';
const syncDeepLink = async (path = router.getCurrent().path): Promise<void> => {
  if (needsPlayback(resolveWorkbenchRoute(path).matched.view)) await playback.ensurePlaybackEngine();
  await syncPlayerDeepLink({ path, activeItems, activePlayingItem, streamLoaded, playItem: actions.playItem });
};
const initialView = resolveWorkbenchRoute(router.resolveCurrent().path).matched.view;
await Promise.all([ensureComponentsForView(initialView), loadWorkbenchRouteRenderer(initialView), ...(needsPlayback(initialView) ? [playback.ensurePlaybackEngine()] : [])]);
document.getElementById('workbench-boot-shell')?.remove();
router.start();

router.subscribe((route) => {
  telemetryBridge.notifyLocation(window.location.href);
  const view = route.matched?.view;
  if (view) void Promise.all([ensureComponentsForView(view), loadWorkbenchRouteRenderer(view)]);
  renderState();
  void syncDeepLink(route.path);
});

bindWorkbenchEvents({
  router, store, getPlayer: () => player, getActiveItems: () => activeItems, getActivePlayingItem: () => activePlayingItem,
  getStreamLoaded: () => streamLoaded, getPlayerEl: () => playerEl, feedback: actionFeedback,
  heroEl: els.heroEl, detailsEl: els.detailsEl, downloadItem: actions.downloadItem, removeDownload: actions.removeDownload,
  onSelectSeason: actions.selectSeason, setSearchQuery: (q) => { searchQuery = q; }, playItem: actions.playItem,
  renderState, browseFilters: els.browseFiltersEl, browseScale: els.browseScaleEl, comicPicker: els.comicPickerEl,
  openDetails: (item) => { router.navigate(`/details/${item.id}`); renderState(); },
  onUtilityAction: (action) => {
    if (action === 'toggle-theme') { applyDisplayTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light', DEFAULT_DISPLAY_THEME_STORAGE_KEY); renderState(); }
    else if (action === 'toggle-inspector' && els.layoutInspectorEl) { if (devTools.isOpen()) devTools.close(); els.layoutInspectorEl.open = !els.layoutInspectorEl.open; renderState(); }
    else if (action === 'toggle-devtools') { if (els.layoutInspectorEl?.open) els.layoutInspectorEl.open = false; devTools.toggle(); renderState(); }
  },
  onSelectCategory: (cat) => { activeCategory = cat; renderState(); }, onSelectScale: (scale) => { activeScale = scale; renderState(); }, onSelectComic: (id) => { activeComicId = id; renderState(); },
  onKeyDown: (e) => handleWorkbenchKeyDown(e, { getInputManager: () => inputManager, spatialNav, router, devTools, layoutInspectorEl: els.layoutInspectorEl, navEl: els.navEl, searchViewEl: els.searchViewEl }),
  onPageHide: () => { stopWatchlistPersistence(); cleanupModality(); telemetryBridge.dispose(); displayBridge.disconnect(); unmountPlayer(); els.sourceLauncherEl?.stop?.(); },
});
await actions.applyBackendFlavor(urlQuery['backend'] || 'jellyfin');
await syncDeepLink();
};
