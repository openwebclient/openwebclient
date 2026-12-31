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
      ['sbc-badge', Atoms.SbcBadge], ['sbc-progress-bar', Atoms.SbcProgressBar], ['sbc-spinner', Atoms.SbcSpinner],
      ['sbc-empty-state', Atoms.SbcEmptyState], ['sbc-qr-code', Atoms.SbcQrCode], ['sbc-slider', Atoms.SbcSlider],
      ['sbc-media-card', Atoms.SbcMediaCard], ['sbc-pagination-bar', Atoms.SbcPaginationBar], ['sbc-confirm-dialog', Atoms.SbcConfirmDialog],
      ['sbc-button', Primitives.SbcButton], ['sbc-cold-start-banner', Primitives.SbcColdStartBanner],
      ['sbc-before-after-card', Primitives.SbcBeforeAfterCard], ['sbc-audit-trace-panel', Primitives.SbcAuditTracePanel],
      ['sbc-modal', Primitives.SbcModal], ['sbc-side-nav', Primitives.SbcSideNav], ['sbc-virtual-keyboard', Primitives.SbcVirtualKeyboard],
      ['sbc-notification-center', Primitives.SbcNotificationCenter], ['sbc-app-version', Primitives.SbcAppVersion],
      ['sbc-responsive-image', Primitives.SbcResponsiveImage], ['sbc-devtools-overlay', DevTools.SbcDevToolsOverlay],
      ['sbc-layout-inspector', Inspector.SbcLayoutInspector], ['sbc-glossary-panel', Glossary.SbcGlossaryPanel],
      ['sbc-glossary-term', Glossary.SbcGlossaryTerm], ['sbc-guided-tour', Chrome.SbcGuidedTour],
      ['sbc-theme-toggle', Chrome.SbcThemeToggle], ['sbc-persona-lens', Chrome.SbcPersonaLens],
      ['sbc-error-screen', Chrome.SbcErrorScreen],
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
      ['sbc-hero', Discovery.SbcHero], ['sbc-carousel', Discovery.SbcCarousel], ['sbc-catalog-filter-bar', Discovery.SbcCatalogFilterBar],
      ['sbc-custom-lists', Discovery.SbcCustomLists], ['sbc-release-calendar', Discovery.SbcReleaseCalendar],
      ['sbc-trailer-preview', Discovery.SbcTrailerPreview], ['sbc-recycler-rail', Recycler.SbcRecyclerRail],
      ['sbc-content-details', Discovery.SbcContentDetails], ['sbc-search-view', Discovery.SbcSearchView], ['sbc-sdui-page', Discovery.SbcSduiPage],
      ['sbc-photo-viewer', Reader.SbcPhotoViewer], ['sbc-community-panel', Community.SbcCommunityPanel],
      ['sbc-downloads-panel', Downloads.SbcDownloadsPanel],
    ];
  },
  account: async () => {
    const [Account, PlayerChrome] = await Promise.all([
      import('@openwebclient/ui-account'),
      import('@openwebclient/ui-player-chrome/end-slate'),
    ]);
    return [
      ['sbc-auth-gate', Account.SbcAuthGate], [SBC_TAGS.ACCOUNT_MENU, Account.SbcAccountMenu], [SBC_TAGS.STEP_FLOW_MODAL, Account.SbcStepFlowModal],
      ['sbc-avatar-picker', Account.SbcAvatarPicker], ['sbc-backdrop-picker', Account.SbcBackdropPicker],
      ['sbc-profile-switcher', Account.SbcProfileSwitcher], ['sbc-profile-manager', Account.SbcProfileManager],
      ['sbc-profile-customization', Account.SbcProfileCustomization], ['sbc-server-switcher', Account.SbcServerSwitcher],
      ['sbc-metadata-editor', Account.SbcMetadataEditor], ['sbc-paywall-plans', Account.SbcPaywallPlans],
      ['sbc-settings-panel', Account.SbcSettingsPanel], ['sbc-settings-router', Account.SbcSettingsRouter],
      ['sbc-compliance-gate', Account.SbcComplianceGate], ['sbc-account-migration', Account.SbcAccountMigration],
      ['sbc-onboarding-splash', Account.SbcOnboardingSplash], ['sbc-end-slate', PlayerChrome.SbcEndSlate],
    ];
  },
  player: async () => {
    const [Player, PlayerChrome] = await Promise.all([
      import('@openwebclient/ui-player'),
      import('@openwebclient/ui-player-chrome'),
    ]);
    return [
      ['sbc-video-player', Player.SbcVideoPlayer], ['sbc-episode-drawer', PlayerChrome.SbcEpisodeDrawer],
      ['sbc-source-launcher', PlayerChrome.SbcSourceLauncher], ['sbc-content-rating-bug', Player.SbcContentRatingBug],
      ['sbc-live-badge', Player.SbcLiveBadge], ['sbc-skip-button', Player.SbcSkipButton], ['sbc-qos-hud', PlayerChrome.SbcQosHud],
      ['sbc-cast-picker', PlayerChrome.SbcCastPicker], ['sbc-subtitle-previewer', PlayerChrome.SbcSubtitlePreviewer],
    ];
  },
  live: async () => {
    const Live = await import('@openwebclient/ui-player-chrome/live-tv');
    return [
      ['sbc-live-countdown', Live.SbcLiveCountdown],
      ['sbc-live-tv-guide', Live.SbcLiveTvGuide],
      ['sbc-syncplay-panel', Live.SbcSyncPlayPanel],
    ];
  },
  books: async () => {
    const Books = await import('@openwebclient/ui-reader/books');
    return [['sbc-book-reader', Books.SbcBookReader]];
  },
  music: async () => {
    const [Mini, Hub] = await Promise.all([
      import('@openwebclient/ui-player-chrome/audio-mini-player'),
      import('@openwebclient/ui-catalog/music'),
    ]);
    return [
      ['sbc-audio-mini-player', Mini.SbcAudioMiniPlayer],
      ['sbc-music-hub', Hub.SbcMusicHub],
    ];
  },
  admin: async () => {
    const Admin = await import('@openwebclient/ui-account/admin');
    return [
      ['sbc-admin-dashboard', Admin.SbcAdminDashboard],
      ['sbc-server-admin-console', Admin.SbcServerAdminConsole],
      ['sbc-setup-wizard', Admin.SbcSetupWizard],
    ];
  },
};
