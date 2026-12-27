import { parseQuery } from '@build-once-spa/client-router';
import {
  applyDeviceTargetPresentation, applyDisplayTheme, applyTheme, bindGlossaryTooltips, bindInputModalityDom,
  buildSampleWebVtt, createClientRouter, createDeviceContext, createEventBus, createInputManager, createOpsSignalsClient,
  createPlaybackEngine, createReactiveStore, createSpatialDomNavigator, DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  getComponentMemoryStats, getDefaultViewportReclaimer, OPEN_COMICS_AND_MANGA_LIBRARY,
  registerAllComponents, registerGlossaryDictionary, type SbcVideoPlayer,
} from '../src/index.ts';
import { mountPlayerInSlot, queryWorkbenchElements, unmountPlayerFromSlot } from './appElements.ts';
import { renderWorkbenchState } from './appRender.ts';
import { loadWorkbenchBackendSnapshot, type WorkbenchBackendSnapshot } from './bridges/backendBridge.ts';
import { mountWorkbenchDevTools } from './bridges/catalogAndDevTools.ts';
import { createWorkbenchDisplayBridge } from './displayMatrixBridge.ts';
import { bindWorkbenchEvents } from './events/bindWorkbenchEvents.ts';
import { handleWorkbenchKeyDown } from './panels/workbenchKeyHandler.ts';
import { initWorkbenchTourAndRole } from './panels/workbenchPanelHelpers.ts';
import { WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES } from './routes.ts';
import { SAMPLE_ITEMS, type WorkbenchSampleItem } from './sampleItems.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { WORKBENCH_GLOSSARY } from './workbenchGlossary.ts';

/** Initializes and mounts the OpenClient Component Workbench SPA in browser environments. */
export function bootWorkbench(): void {
registerAllComponents();
registerGlossaryDictionary(WORKBENCH_GLOSSARY);
bindGlossaryTooltips(document.getElementById('main-content'), WORKBENCH_GLOSSARY);
initWorkbenchTheme();

const els = queryWorkbenchElements();
const urlQuery = parseQuery(window.location.search);
const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });

let deviceContext = createDeviceContext({ targetId: urlQuery['target'] || 'desktop-web' });
let inputManager = createInputManager({ eventBus, deviceContext });
let player = createPlaybackEngine({ deviceContext, eventBus, store });

let activeItems: ReadonlyArray<WorkbenchSampleItem> = SAMPLE_ITEMS;
let activeBackend: WorkbenchBackendSnapshot | null = null;
let activePlayingItem: WorkbenchSampleItem | null = null;
let activeCategory = 'all';
let activeScale = 0;

let activeComicId = OPEN_COMICS_AND_MANGA_LIBRARY[0]?.id ?? '';
let playerEl: SbcVideoPlayer | null = null;
let streamLoaded = false;
let searchQuery = '';

const router = createClientRouter({ eventBus, routes: WORKBENCH_ROUTES });
const spatialNav = createSpatialDomNavigator({ rootContainer: els.shellEl, eventBus });
const signalsMeta = document.querySelector<HTMLMetaElement>('meta[name="ops-signals-url"]')?.content?.trim();

const opsSignals = createOpsSignalsClient({
  app: 'openclient-workbench', targetId: deviceContext.targetId, batchSize: 5, flushIntervalMs: 8000,
  endpointUrl: window.location.protocol === 'https:' && signalsMeta ? signalsMeta : null,
});
let cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });
if (els.navEl) els.navEl.items = [...WORKBENCH_NAV_ITEMS];

const displayBridge = createWorkbenchDisplayBridge({ shellEl: els.shellEl, navEl: els.navEl, getDeviceContext: () => deviceContext, onSync: () => devTools.sync() });
els.layoutInspectorEl?.attachController(displayBridge.controller, els.shellEl);
const guidedTour = initWorkbenchTourAndRole({ guidedTourEl: els.guidedTourEl, rolePanelEl: els.rolePanelEl, layoutInspectorEl: els.layoutInspectorEl, onPlayFirstItem: () => { if (activeItems[0]) void playItem(activeItems[0]); else { router.navigate('/player'); renderState(); } } });
document.addEventListener('sbc-layout-inspector-change', () => { guidedTour.completeStep('layout'); displayBridge.applyCurrent(); devTools.sync(); });

function unmountPlayer(): void { playerEl = unmountPlayerFromSlot(els.playerSlot, playerEl); streamLoaded = false; player.pause?.(); }
function ensurePlayerMounted(): SbcVideoPlayer | null { playerEl = mountPlayerInSlot(els.playerSlot, playerEl); return playerEl; }
const renderState = (): void => renderWorkbenchState({ els, router, store, eventBus, opsSignals, displayBridge, guidedTour, devTools, getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player, getActiveItems: () => activeItems, getActiveBackend: () => activeBackend, getActivePlayingItem: () => activePlayingItem, getActiveCategory: () => activeCategory, getActiveScale: () => activeScale, getActiveComicId: () => activeComicId, getSearchQuery: () => searchQuery, getStreamLoaded: () => streamLoaded, ensurePlayerMounted, unmountPlayer });

async function playItem(item: WorkbenchSampleItem): Promise<void> {
  const fullItem = activeItems.find((i) => i.id === item.id) ?? item;
  const idx = activeItems.findIndex((i) => i.id === fullItem.id);
  activePlayingItem = fullItem;

  player.load(fullItem, {
    upNextItem: activeItems[(idx + 1) % activeItems.length] ?? null,
    playbackInfo: { itemId: fullItem.id, streamUrl: fullItem.streamUrl, format: fullItem.streamFormat, playMethod: 'DirectStream', audioTracks: fullItem.hasEmbeddedSubtitles ? ['en-US'] : ['Default'], subtitleTracks: fullItem.isLive ? ['off'] : fullItem.hasEmbeddedSubtitles ? ['off', 'en'] : ['off', 'en-US'], skipSegments: fullItem.skipSegments ?? [], trickplayCues: [], adBreaks: [] },
  });

  router.navigate(`/player/${fullItem.id}`);
  renderState();
  const mounted = ensurePlayerMounted();
  if (!mounted) return;

  streamLoaded = true;
  await mounted.loadMedia({
    streamUrl: fullItem.streamUrl, format: fullItem.streamFormat, deviceContext, eventBus, autoplay: true,
    subtitlesText: fullItem.isLive || fullItem.hasEmbeddedSubtitles ? null : buildSampleWebVtt(fullItem.title, fullItem.streamFormat.toUpperCase(), fullItem.durationSec, fullItem.synopsis),
  });
  renderState();
}

async function applyBackendFlavor(flavor: string, announce = false): Promise<void> {
  const snapshot = await loadWorkbenchBackendSnapshot(flavor);
  activeBackend = snapshot; activeItems = snapshot.items;
  if (activeItems[0]) { activePlayingItem = activeItems[0]; player.load(activeItems[0], { upNextItem: activeItems[1] ?? null }); }
  if (announce) store.dispatch('NOTIFICATION/PUSH', { message: `Switched source: ${snapshot.label}` });
  renderState();
}

const devTools = mountWorkbenchDevTools({
  overlayEl: els.devToolsEl, getDeviceContext: () => deviceContext, getInputManager: () => inputManager, getPlayer: () => player,
  getBackendFlavor: () => activeBackend?.flavor ?? 'jellyfin', getBackendId: () => activeBackend?.backendId ?? 'local',
  getCapabilitySummary: () => `${applyDeviceTargetPresentation(deviceContext).summary} · ${activeBackend?.label ?? 'Jellyfin'}`,
  getLayoutControl: () => displayBridge.getLayoutControl(),
  getTelemetrySnapshot: () => ({ layout: displayBridge.controller.getLayout(), memory: { ...getComponentMemoryStats(), ...getDefaultViewportReclaimer().getStats() }, opsSignals: opsSignals.getSnapshot() }),
  onSelectTheme: (themeId) => { const t = applyTheme(themeId); store.dispatch('NOTIFICATION/PUSH', { message: `Theme: ${t.label}` }); renderState(); },
  onSelectTarget: (targetId) => {
    guidedTour.completeStep('layout'); cleanupModality();
    deviceContext = createDeviceContext({ targetId }); inputManager = createInputManager({ eventBus, deviceContext });
    cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });

    player = createPlaybackEngine({ deviceContext, eventBus, store }); displayBridge.setDeviceContext(deviceContext);
    if (activeItems[0]) player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
    store.dispatch('NOTIFICATION/PUSH', { message: `Device target: ${applyDeviceTargetPresentation(deviceContext).summary}` });
    renderState();
  },
  onSelectBackend: (flavor) => { void applyBackendFlavor(flavor, true); },
  onToggleLayoutStrict: (enabled) => { displayBridge.toggleStrict(enabled); renderState(); },
  onSelectLayoutMode: (mode) => { guidedTour.completeStep('layout'); displayBridge.selectMode(mode); renderState(); },
  onSelectLayoutScale: (scale01) => { guidedTour.completeStep('layout'); displayBridge.selectScale(scale01); },
  onToggleOpen: (open, overlay) => spatialNav.setFocusTrap(open ? overlay.shadowRoot : null),
  router, eventBus,
});

router.start();
router.subscribe(renderState);

bindWorkbenchEvents({
  router, store, getPlayer: () => player, getActiveItems: () => activeItems, getStreamLoaded: () => streamLoaded,
  setSearchQuery: (q) => { searchQuery = q; }, playItem, renderState, browseFilters: els.browseFiltersEl,
  browseScale: els.browseScaleEl, comicPicker: els.comicPickerEl, openDetails: (item) => { router.navigate(`/details/${item.id}`); renderState(); },
  onUtilityAction: (action) => {
    if (action === 'toggle-theme') { applyDisplayTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light', DEFAULT_DISPLAY_THEME_STORAGE_KEY); renderState(); }
    else if (action === 'toggle-inspector' && els.layoutInspectorEl) { if (devTools.isOpen()) devTools.close(); els.layoutInspectorEl.open = !els.layoutInspectorEl.open; renderState(); }
    else if (action === 'toggle-devtools') { if (els.layoutInspectorEl?.open) els.layoutInspectorEl.open = false; devTools.toggle(); renderState(); }
  },
  onSelectCategory: (cat) => { activeCategory = cat; renderState(); }, onSelectScale: (scale) => { activeScale = scale; renderState(); }, onSelectComic: (id) => { activeComicId = id; renderState(); },
  onKeyDown: (e) => handleWorkbenchKeyDown(e, { getInputManager: () => inputManager, spatialNav, router, devTools, layoutInspectorEl: els.layoutInspectorEl, navEl: els.navEl, searchViewEl: els.searchViewEl }),
  onPageHide: () => { cleanupModality(); displayBridge.disconnect(); unmountPlayer(); els.sourceLauncherEl?.stop?.(); },
});

void applyBackendFlavor(urlQuery['backend'] || 'jellyfin');
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') bootWorkbench();
