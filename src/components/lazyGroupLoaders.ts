import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';
import type { ComponentGroupId } from './lazyRegistryMaps.ts';

/** Key/constructor pair loaded asynchronously for a component domain group. */
type ComponentGroupEntry = readonly [tag: string, ctor: CustomElementConstructor];

/** Async factory returning component definitions for one domain group. */
type ComponentGroupLoader = () => Promise<readonly ComponentGroupEntry[]>;

/** Dynamic `import()` loader table partitioning all 73 `sbc-*` components across 8 domain chunks. */
export const COMPONENT_GROUP_LOADERS: Readonly<Record<ComponentGroupId, ComponentGroupLoader>> = {
  shell: async () => {
    const [Atoms, Primitives, Inspector, DevTools, Glossary, Chrome] = await Promise.all([
      import('@openwebclient/ui-kit/atoms/index'),
      import('@openwebclient/ui-kit/primitives/index'),
      import('@openwebclient/ui-chrome/inspector'),
      import('@openwebclient/ui-chrome/devtools'),
      import('@openwebclient/ui-chrome/glossary'),
      import('@openwebclient/ui-chrome/chrome'),
    ]);
    return [
      [SBC_TAGS.BADGE, Atoms.SbcBadge], [SBC_TAGS.PROGRESS_BAR, Atoms.SbcProgressBar], [SBC_TAGS.SPINNER, Atoms.SbcSpinner],
      [SBC_TAGS.EMPTY_STATE, Atoms.SbcEmptyState], [SBC_TAGS.QR_CODE, Atoms.SbcQrCode], [SBC_TAGS.SLIDER, Atoms.SbcSlider],
      [SBC_TAGS.MEDIA_CARD, Atoms.SbcMediaCard], [SBC_TAGS.PAGINATION_BAR, Atoms.SbcPaginationBar], [SBC_TAGS.CONFIRM_DIALOG, Atoms.SbcConfirmDialog],
      [SBC_TAGS.BUTTON, Primitives.SbcButton], [SBC_TAGS.COLD_START_BANNER, Primitives.SbcColdStartBanner],
      [SBC_TAGS.BEFORE_AFTER_CARD, Primitives.SbcBeforeAfterCard], [SBC_TAGS.AUDIT_TRACE_PANEL, Primitives.SbcAuditTracePanel],
      [SBC_TAGS.MODAL, Primitives.SbcModal], [SBC_TAGS.SIDE_NAV, Primitives.SbcSideNav], [SBC_TAGS.VIRTUAL_KEYBOARD, Primitives.SbcVirtualKeyboard],
      [SBC_TAGS.NOTIFICATION_CENTER, Primitives.SbcNotificationCenter], [SBC_TAGS.APP_VERSION, Primitives.SbcAppVersion],
      [SBC_TAGS.RESPONSIVE_IMAGE, Primitives.SbcResponsiveImage], [SBC_TAGS.DEVTOOLS_OVERLAY, DevTools.SbcDevToolsOverlay],
      [SBC_TAGS.LAYOUT_INSPECTOR, Inspector.SbcLayoutInspector], [SBC_TAGS.GLOSSARY_PANEL, Glossary.SbcGlossaryPanel],
      [SBC_TAGS.GLOSSARY_TERM, Glossary.SbcGlossaryTerm], [SBC_TAGS.GUIDED_TOUR, Chrome.SbcGuidedTour],
      [SBC_TAGS.THEME_TOGGLE, Chrome.SbcThemeToggle], [SBC_TAGS.PERSONA_LENS, Chrome.SbcPersonaLens],
      [SBC_TAGS.ERROR_SCREEN, Chrome.SbcErrorScreen],
    ];
  },
  discovery: async () => {
    const [Discovery, Recycler, Reader, Community, Downloads] = await Promise.all([
      import('@openwebclient/ui-catalog/discovery/index'),
      import('@openwebclient/ui-recycler'),
      import('@openwebclient/ui-reader/photos'),
      import('@openwebclient/ui-catalog/community'),
      import('@openwebclient/ui-catalog/downloads'),
    ]);
    return [
      [SBC_TAGS.HERO, Discovery.SbcHero], [SBC_TAGS.CAROUSEL, Discovery.SbcCarousel], [SBC_TAGS.CATALOG_FILTER_BAR, Discovery.SbcCatalogFilterBar],
      [SBC_TAGS.CUSTOM_LISTS, Discovery.SbcCustomLists], [SBC_TAGS.RELEASE_CALENDAR, Discovery.SbcReleaseCalendar],
      [SBC_TAGS.TRAILER_PREVIEW, Discovery.SbcTrailerPreview], [SBC_TAGS.RECYCLER_RAIL, Recycler.SbcRecyclerRail],
      [SBC_TAGS.CONTENT_DETAILS, Discovery.SbcContentDetails], [SBC_TAGS.SEARCH_VIEW, Discovery.SbcSearchView], [SBC_TAGS.SDUI_PAGE, Discovery.SbcSduiPage],
      [SBC_TAGS.PHOTO_VIEWER, Reader.SbcPhotoViewer], [SBC_TAGS.COMMUNITY_PANEL, Community.SbcCommunityPanel],
      [SBC_TAGS.DOWNLOADS_PANEL, Downloads.SbcDownloadsPanel],
    ];
  },
  account: async () => {
    const [Account, PlayerChrome] = await Promise.all([
      import('@openwebclient/ui-account'),
      import('@openwebclient/ui-player-chrome/end-slate'),
    ]);
    return [
      [SBC_TAGS.AUTH_GATE, Account.SbcAuthGate], [SBC_TAGS.ACCOUNT_MENU, Account.SbcAccountMenu], [SBC_TAGS.STEP_FLOW_MODAL, Account.SbcStepFlowModal],
      [SBC_TAGS.AVATAR_PICKER, Account.SbcAvatarPicker], [SBC_TAGS.BACKDROP_PICKER, Account.SbcBackdropPicker],
      [SBC_TAGS.PROFILE_SWITCHER, Account.SbcProfileSwitcher], [SBC_TAGS.PROFILE_MANAGER, Account.SbcProfileManager],
      [SBC_TAGS.PROFILE_CUSTOMIZATION, Account.SbcProfileCustomization], [SBC_TAGS.SERVER_SWITCHER, Account.SbcServerSwitcher],
      [SBC_TAGS.METADATA_EDITOR, Account.SbcMetadataEditor], [SBC_TAGS.PAYWALL_PLANS, Account.SbcPaywallPlans],
      [SBC_TAGS.SETTINGS_PANEL, Account.SbcSettingsPanel], [SBC_TAGS.SETTINGS_ROUTER, Account.SbcSettingsRouter],
      [SBC_TAGS.COMPLIANCE_GATE, Account.SbcComplianceGate], [SBC_TAGS.ACCOUNT_MIGRATION, Account.SbcAccountMigration],
      [SBC_TAGS.ONBOARDING_SPLASH, Account.SbcOnboardingSplash], [SBC_TAGS.END_SLATE, PlayerChrome.SbcEndSlate],
    ];
  },
  player: async () => {
    const [Player, PlayerChrome] = await Promise.all([
      import('@openwebclient/ui-player'),
      import('@openwebclient/ui-player-chrome'),
    ]);
    return [
      [SBC_TAGS.VIDEO_PLAYER, Player.SbcVideoPlayer], [SBC_TAGS.EPISODE_DRAWER, PlayerChrome.SbcEpisodeDrawer],
      [SBC_TAGS.SOURCE_LAUNCHER, PlayerChrome.SbcSourceLauncher], [SBC_TAGS.CONTENT_RATING_BUG, Player.SbcContentRatingBug],
      [SBC_TAGS.LIVE_BADGE, Player.SbcLiveBadge], [SBC_TAGS.SKIP_BUTTON, Player.SbcSkipButton], [SBC_TAGS.QOS_HUD, PlayerChrome.SbcQosHud],
      [SBC_TAGS.CAST_PICKER, PlayerChrome.SbcCastPicker], [SBC_TAGS.SUBTITLE_PREVIEWER, PlayerChrome.SbcSubtitlePreviewer],
    ];
  },
  live: async () => {
    const Live = await import('@openwebclient/ui-player-chrome/live-tv');
    return [
      [SBC_TAGS.LIVE_COUNTDOWN, Live.SbcLiveCountdown],
      [SBC_TAGS.LIVE_TV_GUIDE, Live.SbcLiveTvGuide],
      [SBC_TAGS.SYNCPLAY_PANEL, Live.SbcSyncPlayPanel],
    ];
  },
  books: async () => {
    const Books = await import('@openwebclient/ui-reader/books');
    return [[SBC_TAGS.BOOK_READER, Books.SbcBookReader]];
  },
  music: async () => {
    const [Mini, Hub] = await Promise.all([
      import('@openwebclient/ui-player-chrome/audio-mini-player'),
      import('@openwebclient/ui-catalog/music'),
    ]);
    return [
      [SBC_TAGS.AUDIO_MINI_PLAYER, Mini.SbcAudioMiniPlayer],
      [SBC_TAGS.MUSIC_HUB, Hub.SbcMusicHub],
    ];
  },
  admin: async () => {
    const Admin = await import('@openwebclient/ui-account/admin');
    return [
      [SBC_TAGS.ADMIN_DASHBOARD, Admin.SbcAdminDashboard],
      [SBC_TAGS.SERVER_ADMIN_CONSOLE, Admin.SbcServerAdminConsole],
      [SBC_TAGS.SETUP_WIZARD, Admin.SbcSetupWizard],
    ];
  },
};
