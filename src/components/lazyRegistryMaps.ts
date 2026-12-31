import { ALL_ROUTE_SLICES, type AppViewId, type ComponentGroupId } from '@openwebclient/app-kit/routing';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

export type { ComponentGroupId };

/** Maps every `sbc-*` Custom Element tag name (75 total) to its lazy-load domain group. */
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
  'sbc-sdui-page': 'discovery', 'sbc-photo-viewer': 'discovery', 'sbc-community-panel': 'discovery',
  'sbc-downloads-panel': 'discovery',
  'sbc-auth-gate': 'account', [SBC_TAGS.ACCOUNT_MENU]: 'account', [SBC_TAGS.STEP_FLOW_MODAL]: 'account',
  'sbc-avatar-picker': 'account', 'sbc-backdrop-picker': 'account',
  'sbc-profile-switcher': 'account', 'sbc-profile-manager': 'account', 'sbc-profile-customization': 'account',
  'sbc-server-switcher': 'account', 'sbc-metadata-editor': 'account', 'sbc-paywall-plans': 'account',
  'sbc-settings-panel': 'account', 'sbc-settings-router': 'account', 'sbc-compliance-gate': 'account',
  'sbc-account-migration': 'account', 'sbc-onboarding-splash': 'account', 'sbc-end-slate': 'account',
  'sbc-error-screen': 'shell',
  'sbc-video-player': 'player', 'sbc-episode-drawer': 'player', 'sbc-source-launcher': 'player',
  'sbc-content-rating-bug': 'player', 'sbc-live-badge': 'player', 'sbc-skip-button': 'player',
  'sbc-qos-hud': 'player', 'sbc-cast-picker': 'player', 'sbc-subtitle-previewer': 'player',
  'sbc-live-countdown': 'live', 'sbc-live-tv-guide': 'live', 'sbc-syncplay-panel': 'live',
  'sbc-book-reader': 'books',
  'sbc-audio-mini-player': 'music', 'sbc-music-hub': 'music',
  'sbc-admin-dashboard': 'admin', 'sbc-server-admin-console': 'admin', 'sbc-setup-wizard': 'admin',
});

const isViewGroupMap = (
  map: Record<string, readonly ComponentGroupId[]>,
): map is Record<AppViewId, readonly ComponentGroupId[]> => ALL_ROUTE_SLICES.every((s) => s.id in map);

const buildComponentViewGroups = (): Readonly<Record<AppViewId, readonly ComponentGroupId[]>> => {
  const map: Record<string, readonly ComponentGroupId[]> = {};
  for (const slice of ALL_ROUTE_SLICES) map[slice.id] = slice.componentGroups;
  if (!isViewGroupMap(map)) throw new Error('Incomplete ALL_ROUTE_SLICES componentGroups');
  return Object.freeze(map);
};

/** Maps shared route view IDs across workbench and composer apps to minimal component groups, derived from `ALL_ROUTE_SLICES`. */
export const COMPONENT_VIEW_GROUPS: Readonly<Record<AppViewId, readonly ComponentGroupId[]>> = /*#__PURE__*/ buildComponentViewGroups();
