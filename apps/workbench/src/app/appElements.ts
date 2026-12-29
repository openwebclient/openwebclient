import type {
  SbcBookReader,
  SbcCarousel,
  SbcContentDetails,
  SbcDevToolsOverlay,
  SbcDownloadsPanel,
  SbcGuidedTour,
  SbcHero,
  SbcLayoutInspector,
  SbcLiveTvGuide,
  SbcNotificationCenter,
  SbcPersonaLens,
  SbcProfileSwitcher,
  SbcRecyclerRail,
  SbcSearchView,
  SbcSettingsPanel,
  SbcSideNav,
  SbcSourceLauncher,
  SbcVideoPlayer,
} from '#src/index.js';
import type { WorkbenchDomElements } from '../shared/index.ts';

export type { WorkbenchDomElements } from '../shared/index.ts';

const byId = <T extends HTMLElement>(id: string): T | null => {
  const holder: object = { el: document.getElementById(id) };
  return Reflect.get(holder, 'el');
};

/** Ensures `<sbc-video-player>` is mounted inside `slot`, creating it once if needed. */
export const mountPlayerInSlot = (slot: HTMLElement | null, current: SbcVideoPlayer | null): SbcVideoPlayer | null => {
  if (!slot) return null;
  if (current && slot.contains(current)) return current;
  slot.innerHTML = '';
  const holder: object = { p: document.createElement('sbc-video-player') };
  const created: SbcVideoPlayer = Reflect.get(holder, 'p');

  created.id = 'player';
  slot.appendChild(created);
  return created;
};

/** Stops and removes any mounted `<sbc-video-player>` inside `slot`. */
export const unmountPlayerFromSlot = (slot: HTMLElement | null, current: SbcVideoPlayer | null): null => {
  if (current) { current.stop?.(); current.remove(); }
  if (slot) slot.innerHTML = '';
  return null;
};

export const queryWorkbenchElements = (): WorkbenchDomElements => {
  return {
    shellEl: document.querySelector<HTMLElement>('.shell'),
    navEl: byId<SbcSideNav>('nav'),
    heroEl: byId<SbcHero>('hero'),
    continueEl: byId<SbcCarousel>('carousel-continue'),
    animeEl: byId<SbcCarousel>('carousel-anime'),
    combatEl: byId<SbcCarousel>('carousel-combat'),
    scifiEl: byId<SbcCarousel>('carousel-scifi'),
    noirEl: byId<SbcCarousel>('carousel-noir'),
    docsEl: byId<SbcCarousel>('carousel-docs'),
    musicEl: byId<SbcCarousel>('carousel-music'),
    browseEl: byId<SbcRecyclerRail>('browse-carousel'),
    browseFiltersEl: byId<HTMLElement>('browse-filters'),
    browseScaleEl: byId<HTMLElement>('browse-scale'),
    comicPickerEl: byId<HTMLElement>('comic-picker'),
    bookReaderEl: byId<SbcBookReader>('book-reader'),
    watchlistEl: byId<SbcCarousel>('watchlist-carousel'),
    watchlistEmptyEl: byId<HTMLElement>('watchlist-empty'),
    searchViewEl: byId<SbcSearchView>('search-view'),
    profilesEl: byId<SbcProfileSwitcher>('profiles'),
    detailsEl: byId<SbcContentDetails>('content-details'),
    libraryDetailsEl: byId<SbcContentDetails>('library-details'),
    playerHeadingEl: byId<HTMLElement>('player-heading'),
    playerSubEl: byId<HTMLElement>('player-sub'),
    playerSlot: byId<HTMLElement>('player-slot'),
    sourceLauncherEl: byId<SbcSourceLauncher>('source-launcher'),
    liveTvGuideEl: byId<SbcLiveTvGuide>('live-tv-guide'),
    settingsEl: byId<SbcSettingsPanel>('settings'),
    serverSwitcherEl: byId<HTMLElement>('server-switcher-host'),
    notifEl: byId<SbcNotificationCenter>('notifications'),
    devToolsEl: byId<SbcDevToolsOverlay>('devtools-overlay'),
    layoutInspectorEl: byId<SbcLayoutInspector>('layout-inspector'),
    rolePanelEl: byId<SbcPersonaLens>('role-perspective-panel'),
    guidedTourEl: byId<SbcGuidedTour>('guided-tour-bar'),
    diagEl: byId<HTMLElement>('diagnostics'),
    actionStatusEl: byId<HTMLElement>('action-feedback'),
    downloadsSlotEl: byId<HTMLElement>('downloads-slot'),
    downloadsPanelEl: byId<SbcDownloadsPanel>('downloads-panel'),
    deviceCapEl: byId<HTMLElement>('device-capability-summary'),
    backendCapEl: byId<HTMLElement>('backend-capability-summary'),
    panels: Array.from(document.querySelectorAll<HTMLElement>('.panel')),
  };
};
