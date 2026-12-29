export {
  canAutoplayHeroPreview,
  isRuntimeHeroPreviewAllowed,
  type HeroPreviewGateInput,
  type RuntimeHeroPreviewContext,
} from './heroPreviewGate.ts';
export {
  ensureSharedChildEl,
  mountSharedEl,
  renderSharedPanelHeader,
} from './domHelpers.ts';
export {
  DEFAULT_WATCHLIST_STORAGE_KEY,
  bindWatchlistPersistence,
  readPersistedWatchlist,
  writePersistedWatchlist,
  type PersistedWatchlistItem,
  type WatchlistStorageLike,
} from './watchlistPersistence.ts';
export {
  renderSharedSettingsView,
  type SharedSettingsRouterElementLike,
  type SharedSettingsViewOptions,
  type SharedSettingsViewResult,
  type SharedSubtitlePreviewerElementLike,
} from './sharedSettingsView.ts';
export {
  renderSharedDetailsView,
  renderSharedLibraryView,
  resolveCatalogDetailsTarget,
  type DetailsCatalogEntryLike,
  type SharedContentDetailsElementLike,
  type SharedDetailsViewOptions,
  type SharedLibraryViewOptions,
} from './sharedDetailsAndLibraryViews.ts';
export {
  renderSharedBrowseView,
  renderSharedSearchView,
  renderSharedWatchlistView,
  type SharedBrowseViewOptions,
  type SharedRecyclerRailElementLike,
  type SharedSearchViewElementLike,
  type SharedSearchViewOptions,
  type SharedWatchlistCarouselElementLike,
  type SharedWatchlistViewOptions,
} from './sharedCatalogViews.ts';
export {
  renderSharedLiveTvView,
  renderSharedOpenMediaView,
  renderSharedPlayerView,
  renderSharedProfilesView,
  type SharedLiveTvViewOptions,
  type SharedOpenMediaViewOptions,
  type SharedPlayerViewOptions,
  type SharedProfilesElementLike,
  type SharedProfilesViewOptions,
  type SharedSourceLauncherElementLike,
} from './sharedMediaViews.ts';
export {
  renderSharedHomeHero,
  renderSharedHomeRails,
  type SharedCarouselElementLike,
  type SharedHeroElementLike,
  type SharedHomeHeroOptions,
  type SharedHomeRailDescriptor,
} from './sharedHomeViews.ts';
export {
  OPENCLIENT_GLOSSARY,
  type SharedGlossaryDictionary,
  type SharedGlossaryEntry,
} from './sharedGlossary.ts';
export {
  SHARED_ROUTE_METADATA,
  isSharedRouteId,
  syncRouteHeaderCopy,
  syncRouteViewLayout,
  type RoutePanelElementLike,
  type RouteTextElementLike,
  type SharedRouteId,
  type SharedRouteMetadata,
} from './routeLayoutSync.ts';
