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
  beginControlFeedback,
  runActionFeedback,
  type FeedbackActionOptions,
  type FeedbackButtonSpec,
  type PendingFeedback,
} from './actionFeedback.ts';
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
  type SharedSettingsBackendSummary,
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
  renderSharedCalendarView,
  renderSharedDownloadsView,
  renderSharedHistoryView,
  renderSharedLibrariesView,
  renderSharedListsView,
  renderSharedMusicView,
  renderSharedPhotosView,
  type SharedCalendarViewOptions,
  type SharedDownloadsViewOptions,
  type SharedHistoryViewOptions,
  type SharedLibrariesViewOptions,
  type SharedListsViewOptions,
  type SharedMusicViewOptions,
  type SharedPhotosViewOptions,
} from './sharedHubViews.ts';
export {
  renderSharedCastView,
  renderSharedCommunityView,
  renderSharedEndSlateView,
  renderSharedLiveCountdownView,
  renderSharedSyncplayView,
  type SharedCastViewOptions,
  type SharedCommunityViewOptions,
  type SharedEndSlateViewOptions,
  type SharedLiveCountdownViewOptions,
  type SharedSyncplayViewOptions,
} from './sharedSocialLiveViews.ts';
export {
  renderSharedAuthView,
  renderSharedMigrationView,
  renderSharedOnboardingView,
  renderSharedPlansView,
  renderSharedProfileCustomizeView,
  renderSharedSoftRegisterView,
  renderSharedTosView,
  type SharedAuthViewOptions,
  type SharedPlansViewOptions,
  type SharedProfileCustomizeViewOptions,
  type SharedTosViewOptions,
} from './sharedAccountFlowViews.ts';
export {
  renderSharedAdminView,
  renderSharedErrorView,
  renderSharedForceUpdateView,
  renderSharedMetadataView,
  renderSharedServersView,
  renderSharedSessionExpiredView,
  renderSharedWizardView,
  toErrorScreenInfo,
  type SharedAdminViewOptions,
  type SharedErrorScreenInfo,
  type SharedErrorViewOptions,
  type SharedForceUpdateViewOptions,
  type SharedMetadataViewOptions,
  type SharedServersViewOptions,
} from './sharedServerAdminViews.ts';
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
