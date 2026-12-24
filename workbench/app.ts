import {
  applyDeviceTargetPresentation, applyDisplayTheme, applyTheme, bindGlossaryTooltips, bindInputModalityDom,
  buildSampleWebVtt, createClientRouter, createDeviceContext, createEventBus, createInputManager, createOpsSignalsClient,
  createPlaybackEngine, createReactiveStore, createSpatialDomNavigator, DEFAULT_DISPLAY_THEME_STORAGE_KEY,
  getComponentMemoryStats, getDefaultViewportReclaimer, OPEN_COMICS_AND_MANGA_LIBRARY,
  registerAllComponents, registerGlossaryDictionary, resolveInitialTheme,
  type SbcBookReader, type SbcCarousel, type SbcContentDetails, type SbcDevToolsOverlay,
  type SbcGuidedTour, type SbcHero, type SbcLayoutInspector, type SbcLiveTvGuide, type SbcNotificationCenter,
  type SbcPersonaLens, type SbcProfileSwitcher, type SbcRecyclerRail, type SbcSearchView, type SbcSettingsPanel,
  type SbcSideNav, type SbcSourceLauncher, type SbcVideoPlayer,
} from '../src/index.ts';
import { loadWorkbenchBackendSnapshot, type WorkbenchBackendSnapshot } from './backendBridge.ts';
import { bindWorkbenchEvents } from './bindWorkbenchEvents.ts';
import { mountWorkbenchDevTools } from './catalogAndDevTools.ts';
import { createWorkbenchDisplayBridge } from './displayMatrixBridge.ts';
import { mountGuidedTourBar } from './guidedTourBar.ts';
import { mergeWorkbenchPlayerState } from './playerCommands.ts';
import { mountRolePerspectiveSwitcher } from './rolePerspectivePanel.ts';
import { buildWorkbenchLoadItems, SAMPLE_ITEMS, WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES, type WorkbenchSampleItem } from './sampleItems.ts';
import { initWorkbenchTheme } from './themeBridge.ts';
import { buildWorkbenchCollectionDetails, buildWorkbenchItemDetails } from './workbenchDetailsHelper.ts';
import { WORKBENCH_GLOSSARY } from './workbenchGlossary.ts';
import { handleWorkbenchKeyDown, initWorkbenchLiveTv, renderComicsPanel, renderHomeCarousels, resolveActivePanel } from './workbenchHelpers.ts';

registerAllComponents();
registerGlossaryDictionary(WORKBENCH_GLOSSARY);
bindGlossaryTooltips(document.getElementById('main-content'), WORKBENCH_GLOSSARY);
initWorkbenchTheme();

const urlParams = new URLSearchParams(window.location.search);
const eventBus = createEventBus();
const store = createReactiveStore({ eventBus });
let deviceContext = createDeviceContext({ targetId: urlParams.get('target') || 'desktop-web' });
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

const shellEl = document.querySelector<HTMLElement>('.shell');
const router = createClientRouter({ eventBus, routes: WORKBENCH_ROUTES });
const spatialNav = createSpatialDomNavigator({ rootContainer: shellEl, eventBus });
const signalsMeta = document.querySelector<HTMLMetaElement>('meta[name="ops-signals-url"]')?.content?.trim();
const opsSignals = createOpsSignalsClient({
  app: 'openclient-workbench', targetId: deviceContext.targetId,
  endpointUrl: window.location.protocol === 'https:' && signalsMeta ? signalsMeta : null,
  batchSize: 5, flushIntervalMs: 8000,
});

const byId = <T extends HTMLElement>(id: string): T | null => document.getElementById(id) as T | null;
const navEl = byId<SbcSideNav>('nav'), heroEl = byId<SbcHero>('hero'), continueEl = byId<SbcCarousel>('carousel-continue'), animeEl = byId<SbcCarousel>('carousel-anime');
const combatEl = byId<SbcCarousel>('carousel-combat'), scifiEl = byId<SbcCarousel>('carousel-scifi'), noirEl = byId<SbcCarousel>('carousel-noir'), docsEl = byId<SbcCarousel>('carousel-docs'), musicEl = byId<SbcCarousel>('carousel-music');
const browseEl = byId<SbcRecyclerRail>('browse-carousel'), browseFiltersEl = byId<HTMLElement>('browse-filters'), browseScaleEl = byId<HTMLElement>('browse-scale'), comicPickerEl = byId<HTMLElement>('comic-picker'), bookReaderEl = byId<SbcBookReader>('book-reader');
const watchlistEl = byId<SbcCarousel>('watchlist-carousel'), watchlistEmptyEl = byId<HTMLElement>('watchlist-empty'), searchViewEl = byId<SbcSearchView>('search-view'), profilesEl = byId<SbcProfileSwitcher>('profiles'), detailsEl = byId<SbcContentDetails>('content-details');
const playerHeadingEl = byId<HTMLElement>('player-heading'), playerSubEl = byId<HTMLElement>('player-sub'), playerSlot = byId<HTMLElement>('player-slot'), sourceLauncherEl = byId<SbcSourceLauncher>('source-launcher'), liveTvGuideEl = byId<SbcLiveTvGuide>('live-tv-guide');
const settingsEl = byId<SbcSettingsPanel>('settings'), notifEl = byId<SbcNotificationCenter>('notifications'), devToolsEl = byId<SbcDevToolsOverlay>('devtools-overlay'), layoutInspectorEl = byId<SbcLayoutInspector>('layout-inspector');
const rolePanelEl = byId<SbcPersonaLens>('role-perspective-panel'), guidedTourEl = byId<SbcGuidedTour>('guided-tour-bar'), diagEl = byId<HTMLElement>('diagnostics'), deviceCapEl = byId<HTMLElement>('device-capability-summary'), backendCapEl = byId<HTMLElement>('backend-capability-summary');
const panels = Array.from(document.querySelectorAll<HTMLElement>('.panel'));

let cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });

if (navEl) navEl.items = [...WORKBENCH_NAV_ITEMS];
initWorkbenchLiveTv(liveTvGuideEl);
const displayBridge = createWorkbenchDisplayBridge({ shellEl, navEl, getDeviceContext: () => deviceContext, onSync: () => devTools.sync() });
layoutInspectorEl?.attachController(displayBridge.controller, shellEl);
const guidedTour = mountGuidedTourBar(guidedTourEl, {
  storage: typeof window !== 'undefined' ? window.sessionStorage : null,
  onStepAction: (id) => {
    if (id === 'player') { if (activeItems[0]) void playItem(activeItems[0]); else { router.navigate('/player'); renderState(); } }
    else if (id === 'layout' && layoutInspectorEl) layoutInspectorEl.open = true;
    else if (id === 'role' && rolePanelEl) {
      rolePanelEl.expanded = true;
      rolePanelEl.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      rolePanelEl.focus?.();
    }
  },
});
mountRolePerspectiveSwitcher(rolePanelEl, { onSelectRole: () => { guidedTour.completeStep('role'); } });
document.addEventListener('sbc-layout-inspector-change', () => { guidedTour.completeStep('layout'); displayBridge.applyCurrent(); devTools.sync(); });

function unmountPlayer(): void {
  if (playerEl) { playerEl.stop?.(); playerEl.remove(); playerEl = null; }
  if (playerSlot) playerSlot.innerHTML = '';
  streamLoaded = false; player.pause?.();
}

function ensurePlayerMounted(): SbcVideoPlayer | null {
  if (!playerSlot) return null;
  if (!playerEl || !playerSlot.contains(playerEl)) {
    playerSlot.innerHTML = '';
    playerEl = document.createElement('sbc-video-player') as SbcVideoPlayer;
    playerEl.id = 'player'; playerSlot.appendChild(playerEl);
  }
  return playerEl;
}

function renderState(): void {
  const st = store.getState();
  const route = router.getCurrent().path;
  const activePanel = resolveActivePanel(route);
  const pres = applyDeviceTargetPresentation(deviceContext);

  for (const panel of panels) {
    const isActive = panel.dataset['panel'] === activePanel;
    panel.classList.toggle('active', isActive);
    panel.hidden = !isActive;
  }

  if (deviceCapEl) deviceCapEl.textContent = pres.summary;
  if (backendCapEl && activeBackend) backendCapEl.textContent = activeBackend.capabilitiesSummary;

  if (activePanel === 'player') {
    guidedTour.completeStep('player');
    const mounted = ensurePlayerMounted();
    if (mounted) mounted.playerState = mergeWorkbenchPlayerState(player.getState(), mounted.playerState, streamLoaded);
    if (playerHeadingEl && activePlayingItem) playerHeadingEl.textContent = activePlayingItem.title;
    if (playerSubEl && activePlayingItem) playerSubEl.textContent = `${activePlayingItem.kind} · ${activePlayingItem.streamFormat.toUpperCase()} — ${activePlayingItem.synopsis}`;
  } else unmountPlayer();

  if (activePanel === 'source' && sourceLauncherEl) { sourceLauncherEl.deviceContext = deviceContext; sourceLauncherEl.eventBus = eventBus; }
  else sourceLauncherEl?.stop?.();

  const layout = displayBridge.applyCurrent();
  const saved = st.watchlist as WorkbenchSampleItem[];
  const themeAttr = document.documentElement.getAttribute('data-theme');
  const activeThemeMode = themeAttr === 'light' || themeAttr === 'dark' ? themeAttr : resolveInitialTheme(DEFAULT_DISPLAY_THEME_STORAGE_KEY);
  const firstProfile = activeBackend?.profiles[0];

  if (navEl) {
    navEl.activePath =
      (route.startsWith('/items/') || route.startsWith('/watch/') || route === '/player') && activePlayingItem?.isLive
        ? '/live-tv'
        : route.startsWith('/items/') || route.startsWith('/watch/')
          ? '/player'
          : route.startsWith('/details/') || route.startsWith('/library/')
            ? '/browse'
            : route;
    navEl.utilityState = { enabled: true, themeMode: activeThemeMode, inspectorOpen: Boolean(layoutInspectorEl?.open), devToolsOpen: devTools.isOpen() };
    navEl.profile = { label: firstProfile?.name || 'Household Profile', initials: (firstProfile?.name || 'OC').slice(0, 2), path: '/profiles' };
  }

  if (activePanel === 'details' && detailsEl) {
    if (route.startsWith('/library/')) {
      const cat = decodeURIComponent(route.slice('/library/'.length) || 'all');
      detailsEl.item = buildWorkbenchCollectionDetails(cat, activeItems);
    } else {
      const id = decodeURIComponent(route.slice('/details/'.length));
      const target = activeItems.find((entry) => entry.id === id) ?? activeItems[0];
      if (target) {
        const isSaved = saved.some((entry) => entry.id === target.id);
        detailsEl.inWatchlist = isSaved;
        detailsEl.item = buildWorkbenchItemDetails(target, isSaved);
      }
    }
  }

  if (heroEl) {
    const heroItem = activeItems[0];
    heroEl.previewGate = { clientClass: deviceContext.clientClass, targetId: deviceContext.targetId, lowMemoryMode: deviceContext.playbackProfile.lowMemoryMode };
    heroEl.inWatchlist = Boolean(heroItem && saved.some((entry) => entry.id === heroItem.id)); heroEl.item = heroItem;
  }

  renderHomeCarousels(activeItems, { continueEl, animeEl, combatEl, scifiEl, noirEl, docsEl, musicEl });
  browseFiltersEl?.querySelectorAll<HTMLButtonElement>('button[data-category]').forEach((b) => b.classList.toggle('active', b.dataset['category'] === activeCategory));
  browseScaleEl?.querySelectorAll<HTMLButtonElement>('button[data-scale]').forEach((b) => b.classList.toggle('active', Number(b.dataset['scale']) === activeScale));

  if (browseEl) {
    const pool = activeScale > activeItems.length ? buildWorkbenchLoadItems(activeScale) : activeItems;
    const filtered = activeCategory === 'all' ? pool : pool.filter((i) => i.category === activeCategory);
    browseEl.titleText = activeCategory === 'all' ? `All Open-Source Titles (${filtered.length})` : `${activeCategory.toUpperCase()} (${filtered.length})`;
    browseEl.items = filtered;
  }

  if (activePanel === 'books') renderComicsPanel(comicPickerEl, bookReaderEl, activeComicId);
  if (profilesEl && activeBackend) profilesEl.profiles = activeBackend.profiles;

  if (searchViewEl) {
    const q = searchQuery.trim().toLowerCase();
    searchViewEl.showVirtualKeyboard = pres.requiresVirtualKeyboard; searchViewEl.query = searchQuery;
    searchViewEl.results = q ? activeItems.filter((i) => `${i.title} ${i.kind} ${i.category} ${i.synopsis}`.toLowerCase().includes(q)) : [...activeItems];
  }

  if (watchlistEmptyEl) watchlistEmptyEl.hidden = saved.length > 0;
  if (watchlistEl) { watchlistEl.hidden = saved.length === 0; watchlistEl.items = saved; }

  if (settingsEl) {
    settingsEl.settings = st.settings;
    settingsEl.deviceInfo = { targetId: deviceContext.targetId, clientClass: deviceContext.clientClass, inputMode: inputManager.getMode(), basePath: router.basePath, packaged: router.packaged, playbackProfile: deviceContext.playbackProfile };
  }
  if (notifEl) notifEl.notifications = st.notifications;

  const memStats = getComponentMemoryStats();
  const reclaimStats = getDefaultViewportReclaimer().getStats();
  opsSignals.recordRouteView(route);
  opsSignals.recordMemorySnapshot({ mountedComponents: memStats.mountedCount, reclaimedRegions: reclaimStats.reclaimedCount });
  if (diagEl) diagEl.textContent = JSON.stringify({ route, activePanel, targetId: deviceContext.targetId, layoutMode: layout.mode, navChrome: layout.navChrome, strictBinding: layout.strictBinding, backendId: activeBackend?.backendId ?? 'local' });
  devTools.sync();
}

async function playItem(item: WorkbenchSampleItem): Promise<void> {
  const fullItem = activeItems.find((i) => i.id === item.id) ?? item;
  const idx = activeItems.findIndex((i) => i.id === fullItem.id);
  const upNext = activeItems[(idx + 1) % activeItems.length] ?? null;

  activePlayingItem = fullItem;
  const playbackInfo = {
    itemId: fullItem.id,
    streamUrl: fullItem.streamUrl,
    format: fullItem.streamFormat,
    playMethod: 'DirectStream' as const,
    audioTracks: fullItem.hasEmbeddedSubtitles ? ['en-US'] : ['Default'],
    subtitleTracks: fullItem.isLive ? ['off'] : fullItem.hasEmbeddedSubtitles ? ['off', 'en'] : ['off', 'en-US'],
    skipSegments: fullItem.skipSegments ?? [],
    trickplayCues: [],
    adBreaks: [],
  };

  player.load(fullItem, { upNextItem: upNext, playbackInfo });
  router.navigate(`/items/${fullItem.id}`);
  renderState();

  const mounted = ensurePlayerMounted();
  if (!mounted) return;
  streamLoaded = true;
  await mounted.loadMedia({
    streamUrl: fullItem.streamUrl, format: fullItem.streamFormat, deviceContext, eventBus, autoplay: true,
    subtitlesText:
      fullItem.isLive || fullItem.hasEmbeddedSubtitles
        ? null
        : buildSampleWebVtt(fullItem.title, fullItem.streamFormat.toUpperCase(), fullItem.durationSec, fullItem.synopsis),
  });
  renderState();
}

async function applyBackendFlavor(flavor: string, announce = false): Promise<void> {
  const snapshot = await loadWorkbenchBackendSnapshot(flavor);
  activeBackend = snapshot;
  activeItems = snapshot.items;
  if (activeItems[0]) {
    activePlayingItem = activeItems[0];
    player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
  }
  if (announce) store.dispatch('NOTIFICATION/PUSH', { message: `Switched source: ${snapshot.label}` });
  renderState();
}

const devTools = mountWorkbenchDevTools({
  overlayEl: devToolsEl,
  getDeviceContext: () => deviceContext,
  getInputManager: () => inputManager,
  getPlayer: () => player,
  getBackendFlavor: () => activeBackend?.flavor ?? 'jellyfin',
  getBackendId: () => activeBackend?.backendId ?? 'local',
  getCapabilitySummary: () => `${applyDeviceTargetPresentation(deviceContext).summary} · ${activeBackend?.label ?? 'Jellyfin'}`,
  getLayoutControl: () => displayBridge.getLayoutControl(),
  getTelemetrySnapshot: () => ({
    layout: displayBridge.controller.getLayout(),
    memory: { ...getComponentMemoryStats(), ...getDefaultViewportReclaimer().getStats() },
    opsSignals: opsSignals.getSnapshot(),
  }),
  onSelectTheme: (themeId) => { const t = applyTheme(themeId); store.dispatch('NOTIFICATION/PUSH', { message: `Theme: ${t.label}` }); renderState(); },
  onSelectTarget: (targetId) => {
    guidedTour.completeStep('layout');
    cleanupModality();
    deviceContext = createDeviceContext({ targetId });
    inputManager = createInputManager({ eventBus, deviceContext });

    cleanupModality = bindInputModalityDom({ targetDocument: document, inputManager, eventBus });
    player = createPlaybackEngine({ deviceContext, eventBus, store });
    displayBridge.setDeviceContext(deviceContext);

    const pres = applyDeviceTargetPresentation(deviceContext);
    if (activeItems[0]) player.load(activeItems[0], { upNextItem: activeItems[1] ?? null });
    store.dispatch('NOTIFICATION/PUSH', { message: `Device target: ${pres.summary}` });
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
  router, store, getPlayer: () => player, getActiveItems: () => activeItems,
  getStreamLoaded: () => streamLoaded, setSearchQuery: (q) => { searchQuery = q; },
  playItem, renderState, browseFilters: browseFiltersEl, browseScale: browseScaleEl, comicPicker: comicPickerEl,
  openDetails: (item) => { router.navigate(`/details/${item.id}`); renderState(); },
  onUtilityAction: (action) => {
    if (action === 'toggle-theme') {
      const nextMode = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyDisplayTheme(nextMode, DEFAULT_DISPLAY_THEME_STORAGE_KEY);
      renderState();
    } else if (action === 'toggle-inspector' && layoutInspectorEl) {
      if (devTools.isOpen()) devTools.close();
      layoutInspectorEl.open = !layoutInspectorEl.open;
      renderState();
    } else if (action === 'toggle-devtools') {
      if (layoutInspectorEl?.open) layoutInspectorEl.open = false;
      devTools.toggle();
      renderState();
    }
  },
  onSelectCategory: (cat) => { activeCategory = cat; renderState(); },
  onSelectScale: (scale) => { activeScale = scale; renderState(); },
  onSelectComic: (id) => { activeComicId = id; renderState(); },
  onKeyDown: (e) => handleWorkbenchKeyDown(e, { getInputManager: () => inputManager, spatialNav, router, devTools, layoutInspectorEl, navEl, searchViewEl }),
  onPageHide: () => { cleanupModality(); displayBridge.disconnect(); unmountPlayer(); sourceLauncherEl?.stop?.(); },
});

void applyBackendFlavor(urlParams.get('backend') || 'jellyfin');
