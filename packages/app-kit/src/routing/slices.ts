import {
  COMPONENT_GROUP_ID,
  ROUTE_LAYOUT_VARIANT,
  ROUTE_MOUNT_POLICY,
  ROUTE_TIER,
} from './enums.ts';
import { defineRoute } from './routeSlice.ts';

const { CORE, EXTENDED } = ROUTE_TIER;
const { CINEMA_BLEED, CATALOG_GRID, THEATER, UTILITY } = ROUTE_LAYOUT_VARIANT;
const { REPLACE, MANAGED_SLOT } = ROUTE_MOUNT_POLICY;
const { SHELL, DISCOVERY, PLAYER, ACCOUNT, LIVE, BOOKS, MUSIC, ADMIN } = COMPONENT_GROUP_ID;

/** Canonical 13 core route slices shared across OpenClient workbench and composer apps. */
export const CORE_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  defineRoute({ id: 'home', tier: CORE, paths: ['/'], label: 'Home', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CINEMA_BLEED, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'browse', tier: CORE, paths: ['/browse'], label: 'Browse', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'library', tier: CORE, paths: ['/library/:id', '/library/:category'], label: 'Library', navGroup: '/browse', componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'details', tier: CORE, paths: ['/details/:id'], label: 'Details', navGroup: '/browse', componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'player', tier: CORE, paths: ['/player', '/player/:id', '/watch/:id'], label: 'Video Player', navGroup: '/player', componentGroups: [SHELL, PLAYER], layoutVariant: THEATER, mountPolicy: MANAGED_SLOT, needsPlaybackEngine: true }),
  defineRoute({ id: 'live-tv', tier: CORE, paths: ['/live-tv'], label: 'Live TV', navGroup: null, componentGroups: [SHELL, PLAYER, LIVE], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: true }),
  defineRoute({ id: 'comics', tier: CORE, paths: ['/comics'], label: 'Comics & Manga', navGroup: null, componentGroups: [SHELL, BOOKS], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'reader', tier: CORE, paths: ['/reader', '/reader/:id'], label: 'Reader', navGroup: '/comics', componentGroups: [SHELL, BOOKS], layoutVariant: THEATER, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'watchlist', tier: CORE, paths: ['/watchlist'], label: 'My List', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'open-media', tier: CORE, paths: ['/open-media'], label: 'Open Media', navGroup: null, componentGroups: [SHELL, PLAYER], layoutVariant: UTILITY, mountPolicy: MANAGED_SLOT, needsPlaybackEngine: true }),
  defineRoute({ id: 'search', tier: CORE, paths: ['/search'], label: 'Search', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'profiles', tier: CORE, paths: ['/profiles'], label: 'Profiles', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'settings', tier: CORE, paths: ['/settings'], label: 'Settings', navGroup: null, componentGroups: [SHELL, ACCOUNT, PLAYER], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
] as const);

/** Canonical 26 extended route slices lifted from composer applications. */
export const EXTENDED_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  defineRoute({ id: 'libraries', tier: EXTENDED, paths: ['/libraries'], label: 'Libraries', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'music', tier: EXTENDED, paths: ['/music'], label: 'Music', navGroup: null, componentGroups: [SHELL, MUSIC], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'photos', tier: EXTENDED, paths: ['/photos'], label: 'Photos', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'downloads', tier: EXTENDED, paths: ['/downloads'], label: 'Downloads', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'history', tier: EXTENDED, paths: ['/history'], label: 'History', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'lists', tier: EXTENDED, paths: ['/lists'], label: 'Custom Lists', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'calendar', tier: EXTENDED, paths: ['/calendar'], label: 'Calendar', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'cast', tier: EXTENDED, paths: ['/cast'], label: 'Cast', navGroup: null, componentGroups: [SHELL, PLAYER], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'community', tier: EXTENDED, paths: ['/community/:id'], label: 'Community', navGroup: null, componentGroups: [SHELL, DISCOVERY], layoutVariant: CATALOG_GRID, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'syncplay', tier: EXTENDED, paths: ['/syncplay'], label: 'SyncPlay', navGroup: null, componentGroups: [SHELL, LIVE], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'live-countdown', tier: EXTENDED, paths: ['/live-countdown/:id'], label: 'Live Countdown', navGroup: null, componentGroups: [SHELL, LIVE], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'end-slate', tier: EXTENDED, paths: ['/end-slate'], label: 'Up Next', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'auth', tier: EXTENDED, paths: ['/auth'], label: 'Sign In', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'profile-customize', tier: EXTENDED, paths: ['/profile-customize'], label: 'Customize Profile', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'plans', tier: EXTENDED, paths: ['/plans'], label: 'Plans', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'onboarding', tier: EXTENDED, paths: ['/onboarding'], label: 'Onboarding', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'migration', tier: EXTENDED, paths: ['/migration'], label: 'Migration', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'soft-register', tier: EXTENDED, paths: ['/soft-register'], label: 'Register', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'tos', tier: EXTENDED, paths: ['/tos'], label: 'Terms of Service', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'servers', tier: EXTENDED, paths: ['/servers'], label: 'Servers', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'admin', tier: EXTENDED, paths: ['/admin'], label: 'Admin', navGroup: null, componentGroups: [SHELL, ADMIN], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'wizard', tier: EXTENDED, paths: ['/wizard'], label: 'Setup Wizard', navGroup: null, componentGroups: [SHELL, ADMIN], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'metadata', tier: EXTENDED, paths: ['/metadata/:id'], label: 'Metadata', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'force-update', tier: EXTENDED, paths: ['/force-update'], label: 'Update Required', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'session-expired', tier: EXTENDED, paths: ['/session-expired'], label: 'Session Expired', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
  defineRoute({ id: 'error', tier: EXTENDED, paths: ['/error'], label: 'Error', navGroup: null, componentGroups: [SHELL, ACCOUNT], layoutVariant: UTILITY, mountPolicy: REPLACE, needsPlaybackEngine: false }),
] as const);

/** All 39 canonical OpenClient route slices. */
export const ALL_ROUTE_SLICES = /*#__PURE__*/ Object.freeze([
  ...CORE_ROUTE_SLICES,
  ...EXTENDED_ROUTE_SLICES,
] as const);
