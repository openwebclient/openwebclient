import { parseQuery } from '@build-once-spa/client-router';
import { ensureComponentsForView, registerComponentGroup } from '#src/components/lazyRegistry.js';
import {
  applyDeviceTargetPresentation, applyDisplayTheme, applyTheme, bindGlossaryTooltips, bindInputModalityDom,
  createClientRouter, createDeviceContext, createEventBus, createInputManager, createOpsSignalsClient,
  createPlaybackEngine, createReactiveStore, createShakaStreamEngine, createSpatialDomNavigator, createVideoElementDriver, DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  getComponentMemoryStats, getDefaultViewportReclaimer, registerDefaultVideoDriver, registerGlossaryDictionary, type SbcVideoPlayer,
} from '#src/index.js';
import { handleWorkbenchKeyDown, mountWorkbenchDevTools } from '../components/index.ts';
import { SAMPLE_ITEMS } from '../features/catalog/index.ts';
import { createServerSwitchController, renderServerSwitcherCard } from '../features/servers/index.ts';
import { createWorkbenchActionFeedback, selectStoreSnapshot, WORKBENCH_GLOSSARY, type WorkbenchBackendSnapshot, type WorkbenchSampleItem } from '../shared/index.ts';
import { mountPlayerInSlot, queryWorkbenchElements, unmountPlayerFromSlot } from './appElements.ts';
import { renderWorkbenchState } from './appRender.ts';
import { bindWorkbenchEvents } from './controllers/index.ts';
import { createWorkbenchDisplayBridge } from './displayMatrixBridge.ts';
import { loadWorkbenchRouteRenderer } from './lazyRouteLoaders.ts';
import { syncPlayerDeepLink } from './playerDeepLink.ts';
import { resolveWorkbenchRoute, WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES } from './routes.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { createWorkbenchActions } from './workbenchActions.ts';
import { initWorkbenchRuntimeConfig } from './workbenchRuntimeConfig.ts';
import { initWorkbenchTourAndRole } from './workbenchTourAndRole.ts';

/** Initializes and mounts the OpenClient Component Workbench SPA in browser environments. */
export const bootWorkbench = async (): Promise<void> => {
const shakaEngine = createShakaStreamEngine();
registerDefaultVideoDriver((opts) => createVideoElementDriver({ ...opts, engines: [shakaEngine] }));
await registerComponentGroup('shell');
registerGlossaryDictionary(WORKBENCH_GLOSSARY);
bindGlossaryTooltips(document.getElementById('main-content'), WORKBENCH_GLOSSARY);
initWorkbenchTheme();

const els = queryWorkbenchElements();
const urlQuery = parseQuery(window.location.search);
const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });
const actionFeedback = createWorkbenchActionFeedback({ statusEl: els.actionStatusEl });

let deviceContext = createDeviceContext({ targetId: urlQuery['target'] || 'desktop-web' });
let inputManager = createInputManager({ eventBus, deviceContext });
let player = createPlaybackEngine({ deviceContext, eventBus, store });

let activeItems: ReadonlyArray<WorkbenchSampleItem> = SAMPLE_ITEMS;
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
const signalsMeta = document.querySelector<HTMLMetaElement>('meta[name="ops-signals-url"]')?.content?.trim();
const runtimeConfigBridge = initWorkbenchRuntimeConfig({ store, eventBus, href: window.location.href, deviceTargetId: deviceContext.targetId, eventTarget: window });
const resolvedSignalsUrl = runtimeConfigBridge.getOpsSignalsEndpointUrl(signalsMeta);
const opsSignals = createOpsSignalsClient({ app: 'openclient-workbench', targetId: deviceContext.targetId, batchSize: 5, flushIntervalMs: 8000, endpointUrl: window.location.protocol === 'https:' && resolvedSignalsUrl ? resolvedSignalsUrl : null });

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

const renderState = (): void => renderWorkbenchState({ els, router, store, eventBus, opsSignals, displayBridge, guidedTour, devTools, getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player, getActiveItems: () => activeItems, getActiveBackend: () => activeBackend, getActivePlayingItem: () => activePlayingItem, getActiveCategory: () => activeCategory, getActiveScale: () => activeScale, getActiveComicId: () => activeComicId, getSearchQuery: () => searchQuery, getStreamLoaded: () => streamLoaded, getDownloads: actions.getDownloads, getActiveSeasonId: actions.getActiveSeasonId, ensurePlayerMounted, unmountPlayer, renderServerSwitcher: (host) => renderServerSwitcherCard(host, serverController) });
const serverController = createServerSwitchController({ pageOrigin: window.location.origin, eventTarget: window, onNotify: (message) => store.dispatch('NOTIFICATION/PUSH', { message }), onFlavorSwitch: (flavor) => actions.applyBackendFlavor(flavor, true), onStateChange: () => renderState() });

const guidedTour = initWorkbenchTourAndRole({ guidedTourEl: els.guidedTourEl, rolePanelEl: els.rolePanelEl, layoutInspectorEl: els.layoutInspectorEl, onPlayFirstItem: () => { if (activeItems[0]) void actions.playItem(activeItems[0], 'tour'); else { router.navigate('/player'); renderState(); } } });
document.addEventListener('sbc-layout-inspector-change', () => { guidedTour.completeStep('layout'); displayBridge.applyCurrent(); devTools.sync(); });

const devTools = mountWorkbenchDevTools({
  overlayEl: els.devToolsEl, getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player,
  getStoreState: () => ({ ...selectStoreSnapshot(store) }),
  getBackendFlavor: () => activeBackend?.flavor ?? 'jellyfin', getBackendId: () => activeBackend?.backendId ?? 'local',
  getCapabilitySummary: () => `${applyDeviceTargetPresentation(deviceContext).summary} · ${activeBackend?.label ?? 'Jellyfin'} · ${serverController.getSummary()}`,
  getPendingBackendFlavor: actions.getPendingBackendFlavor,
  getLayoutControl: () => displayBridge.getLayoutControl(),
  getTelemetrySnapshot: () => ({ layout: displayBridge.controller.getLayout(), memory: { ...getComponentMemoryStats(), ...getDefaultViewportReclaimer().getStats() }, opsSignals: opsSignals.getSnapshot() }),
  onSelectTheme: (themeId) => { const t = applyTheme(themeId); store.dispatch('NOTIFICATION/PUSH', { message: `Theme: ${t.label}` }); renderState(); },
  onSelectTarget: (targetId) => {
    guidedTour.completeStep('layout'); cleanupModality();
    deviceContext = createDeviceContext({ targetId }); inputManager = createInputManager({ eventBus, deviceContext });
    cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });

    player = createPlaybackEngine({ deviceContext, eventBus, store }); displayBridge.setDeviceContext(deviceContext);
    runtimeConfigBridge.notifyDeviceTarget(targetId);
    if (activeItems[0]) player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
    store.dispatch('NOTIFICATION/PUSH', { message: `Device target: ${applyDeviceTargetPresentation(deviceContext).summary}` });
    renderState();
  },
  onSelectBackend: (flavor) => { void actions.applyBackendFlavor(flavor, true); },
  onToggleLayoutStrict: (enabled) => { displayBridge.toggleStrict(enabled); renderState(); },
  onSelectLayoutMode: (mode) => { guidedTour.completeStep('layout'); displayBridge.selectMode(mode); renderState(); },
  onSelectLayoutScale: (scale01) => { guidedTour.completeStep('layout'); displayBridge.selectScale(scale01); },
  onToggleOpen: (open, overlay) => spatialNav.setFocusTrap(open ? overlay.shadowRoot : null),
  router, eventBus,
});

const syncDeepLink = (path = router.getCurrent().path): Promise<void> | null => syncPlayerDeepLink({ path, activeItems, activePlayingItem, streamLoaded, playItem: actions.playItem });
const initialView = resolveWorkbenchRoute(router.getCurrent().path).matched.view;
await Promise.all([ensureComponentsForView(initialView), loadWorkbenchRouteRenderer(initialView)]);
document.getElementById('workbench-boot-shell')?.remove();
router.start();

router.subscribe((route) => {
  runtimeConfigBridge.notifyLocation(window.location.href);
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
  onPageHide: () => { cleanupModality(); runtimeConfigBridge.dispose(); displayBridge.disconnect(); unmountPlayer(); els.sourceLauncherEl?.stop?.(); },
});
await actions.applyBackendFlavor(urlQuery['backend'] || 'jellyfin');
await syncDeepLink();
};
