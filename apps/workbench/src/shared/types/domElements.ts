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
} from '#src/index.js';

/** Typed registry of Workbench DOM hosts resolved from the static shell markup. */
export interface WorkbenchDomElements {
  shellEl: HTMLElement | null;
  navEl: SbcSideNav | null;
  heroEl: SbcHero | null;
  continueEl: SbcCarousel | null;
  animeEl: SbcCarousel | null;
  combatEl: SbcCarousel | null;
  scifiEl: SbcCarousel | null;
  noirEl: SbcCarousel | null;
  docsEl: SbcCarousel | null;
  musicEl: SbcCarousel | null;
  browseEl: SbcRecyclerRail | null;
  browseFiltersEl: HTMLElement | null;
  browseScaleEl: HTMLElement | null;
  comicPickerEl: HTMLElement | null;
  bookReaderEl: SbcBookReader | null;
  watchlistEl: SbcCarousel | null;
  watchlistEmptyEl: HTMLElement | null;
  searchViewEl: SbcSearchView | null;
  profilesEl: SbcProfileSwitcher | null;
  detailsEl: SbcContentDetails | null;
  libraryDetailsEl: SbcContentDetails | null;
  playerHeadingEl: HTMLElement | null;
  playerSubEl: HTMLElement | null;
  playerSlot: HTMLElement | null;
  sourceLauncherEl: SbcSourceLauncher | null;
  liveTvGuideEl: SbcLiveTvGuide | null;
  settingsEl: SbcSettingsPanel | null;
  serverSwitcherEl?: HTMLElement | null;
  notifEl: SbcNotificationCenter | null;
  devToolsEl: SbcDevToolsOverlay | null;
  layoutInspectorEl: SbcLayoutInspector | null;
  rolePanelEl: SbcPersonaLens | null;
  guidedTourEl: SbcGuidedTour | null;
  diagEl: HTMLElement | null;
  actionStatusEl: HTMLElement | null;
  downloadsSlotEl: HTMLElement | null;
  downloadsPanelEl: SbcDownloadsPanel | null;
  deviceCapEl: HTMLElement | null;
  backendCapEl: HTMLElement | null;
  panels: HTMLElement[];
}
