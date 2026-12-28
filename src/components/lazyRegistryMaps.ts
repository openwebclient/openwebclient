/** Logical Web Component domain group for on-demand registration and chunk splitting. */
export type ComponentGroupId = 'shell' | 'discovery' | 'player' | 'account' | 'ecosystem';

/** Maps every `sbc-*` Custom Element tag name (73 total) to its lazy-load domain group. */
export const COMPONENT_GROUP_MAP: Readonly<Record<string, ComponentGroupId>> = /*#__PURE__*/ Object.freeze({
  'sbc-badge': 'shell', 'sbc-progress-bar': 'shell', 'sbc-spinner': 'shell', 'sbc-empty-state': 'shell',
  'sbc-qr-code': 'shell', 'sbc-slider': 'shell', 'sbc-media-card': 'shell', 'sbc-pagination-bar': 'shell',
  'sbc-confirm-dialog': 'shell', 'sbc-button': 'shell', 'sbc-cold-start-banner': 'shell',
  'sbc-before-after-card': 'shell', 'sbc-audit-trace-panel': 'shell', 'sbc-modal': 'shell',
  'sbc-side-nav': 'shell', 'sbc-virtual-keyboard': 'shell', 'sbc-notification-center': 'shell',
  'sbc-app-version': 'shell', 'sbc-responsive-image': 'shell', 'sbc-devtools-overlay': 'shell',
  'sbc-layout-inspector': 'shell', 'sbc-glossary-panel': 'shell', 'sbc-glossary-term': 'shell',
  'sbc-guided-tour': 'shell', 'sbc-theme-toggle': 'shell', 'sbc-persona-lens': 'shell',
  'sbc-hero': 'discovery', 'sbc-carousel': 'discovery', 'sbc-catalog-filter-bar': 'discovery',
  'sbc-custom-lists': 'discovery', 'sbc-release-calendar': 'discovery', 'sbc-trailer-preview': 'discovery',
  'sbc-recycler-rail': 'discovery', 'sbc-content-details': 'discovery', 'sbc-search-view': 'discovery',
  'sbc-sdui-page': 'discovery',
  'sbc-auth-gate': 'account', 'sbc-avatar-picker': 'account', 'sbc-backdrop-picker': 'account',
  'sbc-profile-switcher': 'account', 'sbc-profile-manager': 'account', 'sbc-profile-customization': 'account',
  'sbc-server-switcher': 'account', 'sbc-metadata-editor': 'account', 'sbc-paywall-plans': 'account',
  'sbc-settings-panel': 'account', 'sbc-settings-router': 'account', 'sbc-compliance-gate': 'account',
  'sbc-account-migration': 'account', 'sbc-onboarding-splash': 'account', 'sbc-end-slate': 'account',
  'sbc-error-screen': 'account',
  'sbc-video-player': 'player', 'sbc-episode-drawer': 'player', 'sbc-source-launcher': 'player',
  'sbc-content-rating-bug': 'player', 'sbc-live-badge': 'player', 'sbc-skip-button': 'player', 'sbc-qos-hud': 'player',
  'sbc-live-countdown': 'ecosystem', 'sbc-live-tv-guide': 'ecosystem', 'sbc-syncplay-panel': 'ecosystem',
  'sbc-audio-mini-player': 'ecosystem', 'sbc-downloads-panel': 'ecosystem', 'sbc-cast-picker': 'ecosystem',
  'sbc-community-panel': 'ecosystem', 'sbc-subtitle-previewer': 'ecosystem', 'sbc-admin-dashboard': 'ecosystem',
  'sbc-server-admin-console': 'ecosystem', 'sbc-setup-wizard': 'ecosystem', 'sbc-book-reader': 'ecosystem',
  'sbc-photo-viewer': 'ecosystem', 'sbc-music-hub': 'ecosystem',
});

/** Maps shared route view IDs across workbench and composer apps to minimal component groups. */
export const COMPONENT_VIEW_GROUPS: Readonly<Record<string, readonly ComponentGroupId[]>> = /*#__PURE__*/ Object.freeze({
  home: ['shell', 'discovery'], browse: ['shell', 'discovery'], details: ['shell', 'discovery'],
  search: ['shell', 'discovery'], watchlist: ['shell', 'discovery'], library: ['shell', 'discovery'],
  libraries: ['shell', 'discovery'], player: ['shell', 'player'], 'open-media': ['shell', 'player'],
  'live-tv': ['shell', 'player', 'ecosystem'], comics: ['shell', 'ecosystem'], music: ['shell', 'ecosystem'],
  photos: ['shell', 'ecosystem'], downloads: ['shell', 'ecosystem'], admin: ['shell', 'ecosystem'],
  wizard: ['shell', 'ecosystem'], community: ['shell', 'ecosystem'], syncplay: ['shell', 'ecosystem'],
  profiles: ['shell', 'account'], 'profile-customize': ['shell', 'account'], settings: ['shell', 'account'],
  auth: ['shell', 'account'], plans: ['shell', 'account'], servers: ['shell', 'account'], error: ['shell', 'account'],
});
