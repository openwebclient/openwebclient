import { defineRoute } from './routeSlice.ts';

/** Canonical 13 core route slices shared across OpenClient workbench and composer apps. */
export const CORE_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  defineRoute({ id: 'home', tier: 'core', paths: ['/'], label: 'Home', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'cinema-bleed', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'browse', tier: 'core', paths: ['/browse'], label: 'Browse', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'library', tier: 'core', paths: ['/library/:id', '/library/:category'], label: 'Library', navGroup: '/browse', componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'details', tier: 'core', paths: ['/details/:id'], label: 'Details', navGroup: '/browse', componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'player', tier: 'core', paths: ['/player', '/player/:id', '/watch/:id'], label: 'Video Player', navGroup: '/player', componentGroups: ['shell', 'player'], layoutVariant: 'theater', mountPolicy: 'managed-slot', needsPlaybackEngine: true }),
  defineRoute({ id: 'live-tv', tier: 'core', paths: ['/live-tv'], label: 'Live TV', navGroup: null, componentGroups: ['shell', 'player', 'live'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: true }),
  defineRoute({ id: 'comics', tier: 'core', paths: ['/comics'], label: 'Comics & Manga', navGroup: null, componentGroups: ['shell', 'books'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'reader', tier: 'core', paths: ['/reader', '/reader/:id'], label: 'Reader', navGroup: '/comics', componentGroups: ['shell', 'books'], layoutVariant: 'theater', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'watchlist', tier: 'core', paths: ['/watchlist'], label: 'My List', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'open-media', tier: 'core', paths: ['/open-media'], label: 'Open Media', navGroup: null, componentGroups: ['shell', 'player'], layoutVariant: 'utility', mountPolicy: 'managed-slot', needsPlaybackEngine: true }),
  defineRoute({ id: 'search', tier: 'core', paths: ['/search'], label: 'Search', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'profiles', tier: 'core', paths: ['/profiles'], label: 'Profiles', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'settings', tier: 'core', paths: ['/settings'], label: 'Settings', navGroup: null, componentGroups: ['shell', 'account', 'player'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
] as const);

/** Canonical 26 extended route slices lifted from composer applications. */
export const EXTENDED_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  defineRoute({ id: 'libraries', tier: 'extended', paths: ['/libraries'], label: 'Libraries', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'music', tier: 'extended', paths: ['/music'], label: 'Music', navGroup: null, componentGroups: ['shell', 'music'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'photos', tier: 'extended', paths: ['/photos'], label: 'Photos', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'downloads', tier: 'extended', paths: ['/downloads'], label: 'Downloads', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'history', tier: 'extended', paths: ['/history'], label: 'History', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'lists', tier: 'extended', paths: ['/lists'], label: 'Custom Lists', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'calendar', tier: 'extended', paths: ['/calendar'], label: 'Calendar', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'cast', tier: 'extended', paths: ['/cast'], label: 'Cast', navGroup: null, componentGroups: ['shell', 'player'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'community', tier: 'extended', paths: ['/community/:id'], label: 'Community', navGroup: null, componentGroups: ['shell', 'discovery'], layoutVariant: 'catalog-grid', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'syncplay', tier: 'extended', paths: ['/syncplay'], label: 'SyncPlay', navGroup: null, componentGroups: ['shell', 'live'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'live-countdown', tier: 'extended', paths: ['/live-countdown/:id'], label: 'Live Countdown', navGroup: null, componentGroups: ['shell', 'live'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'end-slate', tier: 'extended', paths: ['/end-slate'], label: 'Up Next', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'auth', tier: 'extended', paths: ['/auth'], label: 'Sign In', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'profile-customize', tier: 'extended', paths: ['/profile-customize'], label: 'Customize Profile', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'plans', tier: 'extended', paths: ['/plans'], label: 'Plans', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'onboarding', tier: 'extended', paths: ['/onboarding'], label: 'Onboarding', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'migration', tier: 'extended', paths: ['/migration'], label: 'Migration', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'soft-register', tier: 'extended', paths: ['/soft-register'], label: 'Register', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'tos', tier: 'extended', paths: ['/tos'], label: 'Terms of Service', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'servers', tier: 'extended', paths: ['/servers'], label: 'Servers', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'admin', tier: 'extended', paths: ['/admin'], label: 'Admin', navGroup: null, componentGroups: ['shell', 'admin'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'wizard', tier: 'extended', paths: ['/wizard'], label: 'Setup Wizard', navGroup: null, componentGroups: ['shell', 'admin'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'metadata', tier: 'extended', paths: ['/metadata/:id'], label: 'Metadata', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'force-update', tier: 'extended', paths: ['/force-update'], label: 'Update Required', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'session-expired', tier: 'extended', paths: ['/session-expired'], label: 'Session Expired', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
  defineRoute({ id: 'error', tier: 'extended', paths: ['/error'], label: 'Error', navGroup: null, componentGroups: ['shell', 'account'], layoutVariant: 'utility', mountPolicy: 'replace', needsPlaybackEngine: false }),
] as const);

/** All 39 canonical OpenClient route slices. */
export const ALL_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  ...CORE_ROUTE_SLICES,
  ...EXTENDED_ROUTE_SLICES,
] as const);
