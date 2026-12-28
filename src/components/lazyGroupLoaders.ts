import type { ComponentGroupId } from './lazyRegistryMaps.ts';

/** Key/constructor pair loaded asynchronously for a component domain group. */
type ComponentGroupEntry = readonly [tag: string, ctor: CustomElementConstructor];

/** Async factory returning component definitions for one domain group. */
type ComponentGroupLoader = () => Promise<readonly ComponentGroupEntry[]>;

/** Dynamic `import()` loader table partitioning all 73 `sbc-*` components across 5 domain chunks. */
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
    ];
  },
  discovery: async () => {
    const [Discovery, Recycler] = await Promise.all([
      import('@openwebclient/ui-catalog/discovery/index'),
      import('@openwebclient/ui-catalog/recycler/index'),
    ]);
    return [
      ['sbc-hero', Discovery.SbcHero], ['sbc-carousel', Discovery.SbcCarousel], ['sbc-catalog-filter-bar', Discovery.SbcCatalogFilterBar],
      ['sbc-custom-lists', Discovery.SbcCustomLists], ['sbc-release-calendar', Discovery.SbcReleaseCalendar],
      ['sbc-trailer-preview', Discovery.SbcTrailerPreview], ['sbc-recycler-rail', Recycler.SbcRecyclerRail],
      ['sbc-content-details', Discovery.SbcContentDetails], ['sbc-search-view', Discovery.SbcSearchView], ['sbc-sdui-page', Discovery.SbcSduiPage],
    ];
  },
  account: async () => {
    const [Account, Flows] = await Promise.all([
      import('@openwebclient/ui-catalog/account/index'),
      import('@openwebclient/ui-catalog/flows/index'),
    ]);
    return [
      ['sbc-auth-gate', Account.SbcAuthGate], ['sbc-avatar-picker', Account.SbcAvatarPicker], ['sbc-backdrop-picker', Account.SbcBackdropPicker],
      ['sbc-profile-switcher', Account.SbcProfileSwitcher], ['sbc-profile-manager', Flows.SbcProfileManager],
      ['sbc-profile-customization', Account.SbcProfileCustomization], ['sbc-server-switcher', Account.SbcServerSwitcher],
      ['sbc-metadata-editor', Account.SbcMetadataEditor], ['sbc-paywall-plans', Flows.SbcPaywallPlans],
      ['sbc-settings-panel', Account.SbcSettingsPanel], ['sbc-settings-router', Flows.SbcSettingsRouter],
      ['sbc-compliance-gate', Flows.SbcComplianceGate], ['sbc-account-migration', Flows.SbcAccountMigration],
      ['sbc-onboarding-splash', Flows.SbcOnboardingSplash], ['sbc-end-slate', Flows.SbcEndSlate], ['sbc-error-screen', Flows.SbcErrorScreen],
    ];
  },
  player: async () => {
    const Player = await import('@openwebclient/ui-player');
    return [
      ['sbc-video-player', Player.SbcVideoPlayer], ['sbc-episode-drawer', Player.SbcEpisodeDrawer],
      ['sbc-source-launcher', Player.SbcSourceLauncher], ['sbc-content-rating-bug', Player.SbcContentRatingBug],
      ['sbc-live-badge', Player.SbcLiveBadge], ['sbc-skip-button', Player.SbcSkipButton], ['sbc-qos-hud', Player.SbcQosHud],
    ];
  },
  ecosystem: async () => {
    const Ecosystem = await import('@openwebclient/ui-ecosystem');
    return [
      ['sbc-live-countdown', Ecosystem.SbcLiveCountdown], ['sbc-live-tv-guide', Ecosystem.SbcLiveTvGuide],
      ['sbc-syncplay-panel', Ecosystem.SbcSyncPlayPanel], ['sbc-audio-mini-player', Ecosystem.SbcAudioMiniPlayer],
      ['sbc-downloads-panel', Ecosystem.SbcDownloadsPanel], ['sbc-cast-picker', Ecosystem.SbcCastPicker],
      ['sbc-community-panel', Ecosystem.SbcCommunityPanel], ['sbc-subtitle-previewer', Ecosystem.SbcSubtitlePreviewer],
      ['sbc-admin-dashboard', Ecosystem.SbcAdminDashboard], ['sbc-server-admin-console', Ecosystem.SbcServerAdminConsole],
      ['sbc-setup-wizard', Ecosystem.SbcSetupWizard], ['sbc-book-reader', Ecosystem.SbcBookReader],
      ['sbc-photo-viewer', Ecosystem.SbcPhotoViewer], ['sbc-music-hub', Ecosystem.SbcMusicHub],
    ];
  },
};
