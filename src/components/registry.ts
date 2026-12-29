import * as Account from '@openwebclient/ui-catalog/account/index';
import * as Admin from '@openwebclient/ui-admin';
import * as Atoms from '@openwebclient/ui-kit/atoms/index';
import * as Books from '@openwebclient/ui-books';
import * as Chrome from '@openwebclient/ui-chrome/chrome';
import * as Community from '@openwebclient/ui-catalog/community';
import * as DevTools from '@openwebclient/ui-chrome/devtools';
import * as Discovery from '@openwebclient/ui-catalog/discovery/index';
import * as Downloads from '@openwebclient/ui-catalog/downloads';
import * as Flows from '@openwebclient/ui-catalog/flows/index';
import * as Glossary from '@openwebclient/ui-chrome/glossary';
import * as Inspector from '@openwebclient/ui-chrome/inspector';
import * as Live from '@openwebclient/ui-live';
import * as Music from '@openwebclient/ui-music';
import * as Photos from '@openwebclient/ui-catalog/photos';
import * as Primitives from '@openwebclient/ui-kit/primitives/index';
import * as Recycler from '@openwebclient/ui-catalog/recycler/index';
import * as Player from '@openwebclient/ui-player';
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
  'sbc-profile-manager': Flows.SbcProfileManager,
  'sbc-profile-customization': Account.SbcProfileCustomization,
  'sbc-server-switcher': Account.SbcServerSwitcher,
  'sbc-metadata-editor': Account.SbcMetadataEditor,
  'sbc-paywall-plans': Flows.SbcPaywallPlans,
  'sbc-settings-panel': Account.SbcSettingsPanel,
  'sbc-settings-router': Flows.SbcSettingsRouter,
  'sbc-compliance-gate': Flows.SbcComplianceGate,
  'sbc-account-migration': Flows.SbcAccountMigration,
  'sbc-onboarding-splash': Flows.SbcOnboardingSplash,
  'sbc-end-slate': Flows.SbcEndSlate,
  'sbc-error-screen': Flows.SbcErrorScreen,
  'sbc-video-player': Player.SbcVideoPlayer,
  'sbc-episode-drawer': Player.SbcEpisodeDrawer,
  'sbc-source-launcher': Player.SbcSourceLauncher,
  'sbc-content-rating-bug': Player.SbcContentRatingBug,
  'sbc-live-badge': Player.SbcLiveBadge,
  'sbc-skip-button': Player.SbcSkipButton,
  'sbc-qos-hud': Player.SbcQosHud,
  'sbc-live-countdown': Live.SbcLiveCountdown,
  'sbc-live-tv-guide': Live.SbcLiveTvGuide,
  'sbc-syncplay-panel': Live.SbcSyncPlayPanel,
  'sbc-audio-mini-player': Music.SbcAudioMiniPlayer,
  'sbc-downloads-panel': Downloads.SbcDownloadsPanel,
  'sbc-cast-picker': Player.SbcCastPicker,
  'sbc-community-panel': Community.SbcCommunityPanel,
  'sbc-subtitle-previewer': Player.SbcSubtitlePreviewer,
  'sbc-admin-dashboard': Admin.SbcAdminDashboard,
  'sbc-server-admin-console': Admin.SbcServerAdminConsole,
  'sbc-setup-wizard': Admin.SbcSetupWizard,
  'sbc-book-reader': Books.SbcBookReader,
  'sbc-photo-viewer': Photos.SbcPhotoViewer,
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
