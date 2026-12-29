import * as Account from '@openwebclient/ui-account';
import * as Atoms from '@openwebclient/ui-kit/atoms/index';
import * as Chrome from '@openwebclient/ui-chrome/chrome';
import * as Community from '@openwebclient/ui-catalog/community';
import * as DevTools from '@openwebclient/ui-chrome/devtools';
import * as Discovery from '@openwebclient/ui-catalog/discovery/index';
import * as Downloads from '@openwebclient/ui-catalog/downloads';
import * as Glossary from '@openwebclient/ui-chrome/glossary';
import * as Inspector from '@openwebclient/ui-chrome/inspector';
import * as Music from '@openwebclient/ui-catalog/music';
import * as Player from '@openwebclient/ui-player';
import * as PlayerChrome from '@openwebclient/ui-player-chrome';
import * as Primitives from '@openwebclient/ui-kit/primitives/index';
import * as Reader from '@openwebclient/ui-reader';
import * as Recycler from '@openwebclient/ui-recycler';
import type { CustomElementsRegistryLike } from '@openwebclient/ui-kit/lazy-registry';

export type { CustomElementsRegistryLike };

/** Complete tag-name to Custom Element class map for all `sbc-*` components. */
export const COMPONENT_REGISTRY = /*#__PURE__*/ Object.freeze({
  'sbc-badge': Atoms.SbcBadge,
  'sbc-progress-bar': Atoms.SbcProgressBar,
  'sbc-spinner': Atoms.SbcSpinner,
  'sbc-empty-state': Atoms.SbcEmptyState,
  'sbc-qr-code': Atoms.SbcQrCode,
  'sbc-slider': Atoms.SbcSlider,
  'sbc-media-card': Atoms.SbcMediaCard,
  'sbc-pagination-bar': Atoms.SbcPaginationBar,
  'sbc-confirm-dialog': Atoms.SbcConfirmDialog,
  'sbc-button': Primitives.SbcButton,
  'sbc-cold-start-banner': Primitives.SbcColdStartBanner,
  'sbc-before-after-card': Primitives.SbcBeforeAfterCard,
  'sbc-audit-trace-panel': Primitives.SbcAuditTracePanel,
  'sbc-modal': Primitives.SbcModal,
  'sbc-side-nav': Primitives.SbcSideNav,
  'sbc-virtual-keyboard': Primitives.SbcVirtualKeyboard,
  'sbc-notification-center': Primitives.SbcNotificationCenter,
  'sbc-app-version': Primitives.SbcAppVersion,
  'sbc-responsive-image': Primitives.SbcResponsiveImage,
  'sbc-devtools-overlay': DevTools.SbcDevToolsOverlay,
  'sbc-layout-inspector': Inspector.SbcLayoutInspector,
  'sbc-glossary-panel': Glossary.SbcGlossaryPanel,
  'sbc-glossary-term': Glossary.SbcGlossaryTerm,
  'sbc-guided-tour': Chrome.SbcGuidedTour,
  'sbc-theme-toggle': Chrome.SbcThemeToggle,
  'sbc-persona-lens': Chrome.SbcPersonaLens,
  'sbc-error-screen': Chrome.SbcErrorScreen,
  'sbc-hero': Discovery.SbcHero,
  'sbc-carousel': Discovery.SbcCarousel,
  'sbc-catalog-filter-bar': Discovery.SbcCatalogFilterBar,
  'sbc-custom-lists': Discovery.SbcCustomLists,
  'sbc-release-calendar': Discovery.SbcReleaseCalendar,
  'sbc-trailer-preview': Discovery.SbcTrailerPreview,
  'sbc-recycler-rail': Recycler.SbcRecyclerRail,
  'sbc-content-details': Discovery.SbcContentDetails,
  'sbc-search-view': Discovery.SbcSearchView,
  'sbc-sdui-page': Discovery.SbcSduiPage,
  'sbc-auth-gate': Account.SbcAuthGate,
  'sbc-avatar-picker': Account.SbcAvatarPicker,
  'sbc-backdrop-picker': Account.SbcBackdropPicker,
  'sbc-profile-switcher': Account.SbcProfileSwitcher,
  'sbc-profile-manager': Account.SbcProfileManager,
  'sbc-profile-customization': Account.SbcProfileCustomization,
  'sbc-server-switcher': Account.SbcServerSwitcher,
  'sbc-metadata-editor': Account.SbcMetadataEditor,
  'sbc-paywall-plans': Account.SbcPaywallPlans,
  'sbc-settings-panel': Account.SbcSettingsPanel,
  'sbc-settings-router': Account.SbcSettingsRouter,
  'sbc-compliance-gate': Account.SbcComplianceGate,
  'sbc-account-migration': Account.SbcAccountMigration,
  'sbc-onboarding-splash': Account.SbcOnboardingSplash,
  'sbc-end-slate': PlayerChrome.SbcEndSlate,
  'sbc-video-player': Player.SbcVideoPlayer,
  'sbc-episode-drawer': PlayerChrome.SbcEpisodeDrawer,
  'sbc-source-launcher': PlayerChrome.SbcSourceLauncher,
  'sbc-content-rating-bug': Player.SbcContentRatingBug,
  'sbc-live-badge': Player.SbcLiveBadge,
  'sbc-skip-button': Player.SbcSkipButton,
  'sbc-qos-hud': PlayerChrome.SbcQosHud,
  'sbc-live-countdown': PlayerChrome.SbcLiveCountdown,
  'sbc-live-tv-guide': PlayerChrome.SbcLiveTvGuide,
  'sbc-syncplay-panel': PlayerChrome.SbcSyncPlayPanel,
  'sbc-audio-mini-player': PlayerChrome.SbcAudioMiniPlayer,
  'sbc-downloads-panel': Downloads.SbcDownloadsPanel,
  'sbc-cast-picker': PlayerChrome.SbcCastPicker,
  'sbc-community-panel': Community.SbcCommunityPanel,
  'sbc-subtitle-previewer': PlayerChrome.SbcSubtitlePreviewer,
  'sbc-admin-dashboard': Account.SbcAdminDashboard,
  'sbc-server-admin-console': Account.SbcServerAdminConsole,
  'sbc-setup-wizard': Account.SbcSetupWizard,
  'sbc-book-reader': Reader.SbcBookReader,
  'sbc-photo-viewer': Reader.SbcPhotoViewer,
  'sbc-music-hub': Music.SbcMusicHub,
});

export const registerAllComponents = (
  registry: CustomElementsRegistryLike | null =
    typeof customElements !== 'undefined' ? customElements : null,
): string[] => {
  if (!registry || typeof registry.define !== 'function') {
    return [];
  }

  const registered: string[] = [];
  for (const [tag, ctor] of Object.entries(COMPONENT_REGISTRY)) {
    if (!registry.get(tag)) {
      registry.define(tag, ctor);
      registered.push(tag);
    }
  }

  return registered;
};
