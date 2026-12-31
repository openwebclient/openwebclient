import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';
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
  [SBC_TAGS.BADGE]: Atoms.SbcBadge,
  [SBC_TAGS.PROGRESS_BAR]: Atoms.SbcProgressBar,
  [SBC_TAGS.SPINNER]: Atoms.SbcSpinner,
  [SBC_TAGS.EMPTY_STATE]: Atoms.SbcEmptyState,
  [SBC_TAGS.QR_CODE]: Atoms.SbcQrCode,
  [SBC_TAGS.SLIDER]: Atoms.SbcSlider,
  [SBC_TAGS.MEDIA_CARD]: Atoms.SbcMediaCard,
  [SBC_TAGS.PAGINATION_BAR]: Atoms.SbcPaginationBar,
  [SBC_TAGS.CONFIRM_DIALOG]: Atoms.SbcConfirmDialog,
  [SBC_TAGS.BUTTON]: Primitives.SbcButton,
  [SBC_TAGS.COLD_START_BANNER]: Primitives.SbcColdStartBanner,
  [SBC_TAGS.BEFORE_AFTER_CARD]: Primitives.SbcBeforeAfterCard,
  [SBC_TAGS.AUDIT_TRACE_PANEL]: Primitives.SbcAuditTracePanel,
  [SBC_TAGS.MODAL]: Primitives.SbcModal,
  [SBC_TAGS.SIDE_NAV]: Primitives.SbcSideNav,
  [SBC_TAGS.VIRTUAL_KEYBOARD]: Primitives.SbcVirtualKeyboard,
  [SBC_TAGS.NOTIFICATION_CENTER]: Primitives.SbcNotificationCenter,
  [SBC_TAGS.APP_VERSION]: Primitives.SbcAppVersion,
  [SBC_TAGS.RESPONSIVE_IMAGE]: Primitives.SbcResponsiveImage,
  [SBC_TAGS.DEVTOOLS_OVERLAY]: DevTools.SbcDevToolsOverlay,
  [SBC_TAGS.LAYOUT_INSPECTOR]: Inspector.SbcLayoutInspector,
  [SBC_TAGS.GLOSSARY_PANEL]: Glossary.SbcGlossaryPanel,
  [SBC_TAGS.GLOSSARY_TERM]: Glossary.SbcGlossaryTerm,
  [SBC_TAGS.GUIDED_TOUR]: Chrome.SbcGuidedTour,
  [SBC_TAGS.THEME_TOGGLE]: Chrome.SbcThemeToggle,
  [SBC_TAGS.PERSONA_LENS]: Chrome.SbcPersonaLens,
  [SBC_TAGS.ERROR_SCREEN]: Chrome.SbcErrorScreen,
  [SBC_TAGS.HERO]: Discovery.SbcHero,
  [SBC_TAGS.CAROUSEL]: Discovery.SbcCarousel,
  [SBC_TAGS.CATALOG_FILTER_BAR]: Discovery.SbcCatalogFilterBar,
  [SBC_TAGS.CUSTOM_LISTS]: Discovery.SbcCustomLists,
  [SBC_TAGS.RELEASE_CALENDAR]: Discovery.SbcReleaseCalendar,
  [SBC_TAGS.TRAILER_PREVIEW]: Discovery.SbcTrailerPreview,
  [SBC_TAGS.RECYCLER_RAIL]: Recycler.SbcRecyclerRail,
  [SBC_TAGS.CONTENT_DETAILS]: Discovery.SbcContentDetails,
  [SBC_TAGS.SEARCH_VIEW]: Discovery.SbcSearchView,
  [SBC_TAGS.SDUI_PAGE]: Discovery.SbcSduiPage,
  [SBC_TAGS.AUTH_GATE]: Account.SbcAuthGate,
  [SBC_TAGS.ACCOUNT_MENU]: Account.SbcAccountMenu,
  [SBC_TAGS.STEP_FLOW_MODAL]: Account.SbcStepFlowModal,
  [SBC_TAGS.AVATAR_PICKER]: Account.SbcAvatarPicker,
  [SBC_TAGS.BACKDROP_PICKER]: Account.SbcBackdropPicker,
  [SBC_TAGS.PROFILE_SWITCHER]: Account.SbcProfileSwitcher,
  [SBC_TAGS.PROFILE_MANAGER]: Account.SbcProfileManager,
  [SBC_TAGS.PROFILE_CUSTOMIZATION]: Account.SbcProfileCustomization,
  [SBC_TAGS.SERVER_SWITCHER]: Account.SbcServerSwitcher,
  [SBC_TAGS.METADATA_EDITOR]: Account.SbcMetadataEditor,
  [SBC_TAGS.PAYWALL_PLANS]: Account.SbcPaywallPlans,
  [SBC_TAGS.SETTINGS_PANEL]: Account.SbcSettingsPanel,
  [SBC_TAGS.SETTINGS_ROUTER]: Account.SbcSettingsRouter,
  [SBC_TAGS.COMPLIANCE_GATE]: Account.SbcComplianceGate,
  [SBC_TAGS.ACCOUNT_MIGRATION]: Account.SbcAccountMigration,
  [SBC_TAGS.ONBOARDING_SPLASH]: Account.SbcOnboardingSplash,
  [SBC_TAGS.END_SLATE]: PlayerChrome.SbcEndSlate,
  [SBC_TAGS.VIDEO_PLAYER]: Player.SbcVideoPlayer,
  [SBC_TAGS.EPISODE_DRAWER]: PlayerChrome.SbcEpisodeDrawer,
  [SBC_TAGS.SOURCE_LAUNCHER]: PlayerChrome.SbcSourceLauncher,
  [SBC_TAGS.CONTENT_RATING_BUG]: Player.SbcContentRatingBug,
  [SBC_TAGS.LIVE_BADGE]: Player.SbcLiveBadge,
  [SBC_TAGS.SKIP_BUTTON]: Player.SbcSkipButton,
  [SBC_TAGS.QOS_HUD]: PlayerChrome.SbcQosHud,
  [SBC_TAGS.LIVE_COUNTDOWN]: PlayerChrome.SbcLiveCountdown,
  [SBC_TAGS.LIVE_TV_GUIDE]: PlayerChrome.SbcLiveTvGuide,
  [SBC_TAGS.SYNCPLAY_PANEL]: PlayerChrome.SbcSyncPlayPanel,
  [SBC_TAGS.AUDIO_MINI_PLAYER]: PlayerChrome.SbcAudioMiniPlayer,
  [SBC_TAGS.DOWNLOADS_PANEL]: Downloads.SbcDownloadsPanel,
  [SBC_TAGS.CAST_PICKER]: PlayerChrome.SbcCastPicker,
  [SBC_TAGS.COMMUNITY_PANEL]: Community.SbcCommunityPanel,
  [SBC_TAGS.SUBTITLE_PREVIEWER]: PlayerChrome.SbcSubtitlePreviewer,
  [SBC_TAGS.ADMIN_DASHBOARD]: Account.SbcAdminDashboard,
  [SBC_TAGS.SERVER_ADMIN_CONSOLE]: Account.SbcServerAdminConsole,
  [SBC_TAGS.SETUP_WIZARD]: Account.SbcSetupWizard,
  [SBC_TAGS.BOOK_READER]: Reader.SbcBookReader,
  [SBC_TAGS.PHOTO_VIEWER]: Reader.SbcPhotoViewer,
  [SBC_TAGS.MUSIC_HUB]: Music.SbcMusicHub,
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
