import { ALL_ROUTE_SLICES, type AppViewId, type ComponentGroupId } from '@openwebclient/app-kit/routing';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

export type { ComponentGroupId };

/** Maps every `sbc-*` Custom Element tag name (75 total) to its lazy-load domain group. */
export const COMPONENT_GROUP_MAP: Readonly<Record<string, ComponentGroupId>> = /*#__PURE__*/ Object.freeze({
  [SBC_TAGS.BADGE]: 'shell', [SBC_TAGS.PROGRESS_BAR]: 'shell', [SBC_TAGS.SPINNER]: 'shell', [SBC_TAGS.EMPTY_STATE]: 'shell',
  [SBC_TAGS.QR_CODE]: 'shell', [SBC_TAGS.SLIDER]: 'shell', [SBC_TAGS.MEDIA_CARD]: 'shell', [SBC_TAGS.PAGINATION_BAR]: 'shell',
  [SBC_TAGS.CONFIRM_DIALOG]: 'shell', [SBC_TAGS.BUTTON]: 'shell', [SBC_TAGS.COLD_START_BANNER]: 'shell',
  [SBC_TAGS.BEFORE_AFTER_CARD]: 'shell', [SBC_TAGS.AUDIT_TRACE_PANEL]: 'shell', [SBC_TAGS.MODAL]: 'shell',
  [SBC_TAGS.SIDE_NAV]: 'shell', [SBC_TAGS.VIRTUAL_KEYBOARD]: 'shell', [SBC_TAGS.NOTIFICATION_CENTER]: 'shell',
  [SBC_TAGS.APP_VERSION]: 'shell', [SBC_TAGS.RESPONSIVE_IMAGE]: 'shell', [SBC_TAGS.DEVTOOLS_OVERLAY]: 'shell',
  [SBC_TAGS.LAYOUT_INSPECTOR]: 'shell', [SBC_TAGS.GLOSSARY_PANEL]: 'shell', [SBC_TAGS.GLOSSARY_TERM]: 'shell',
  [SBC_TAGS.GUIDED_TOUR]: 'shell', [SBC_TAGS.THEME_TOGGLE]: 'shell', [SBC_TAGS.PERSONA_LENS]: 'shell',
  [SBC_TAGS.HERO]: 'discovery', [SBC_TAGS.CAROUSEL]: 'discovery', [SBC_TAGS.CATALOG_FILTER_BAR]: 'discovery',
  [SBC_TAGS.CUSTOM_LISTS]: 'discovery', [SBC_TAGS.RELEASE_CALENDAR]: 'discovery', [SBC_TAGS.TRAILER_PREVIEW]: 'discovery',
  [SBC_TAGS.RECYCLER_RAIL]: 'discovery', [SBC_TAGS.CONTENT_DETAILS]: 'discovery', [SBC_TAGS.SEARCH_VIEW]: 'discovery',
  [SBC_TAGS.SDUI_PAGE]: 'discovery', [SBC_TAGS.PHOTO_VIEWER]: 'discovery', [SBC_TAGS.COMMUNITY_PANEL]: 'discovery',
  [SBC_TAGS.DOWNLOADS_PANEL]: 'discovery',
  [SBC_TAGS.AUTH_GATE]: 'account', [SBC_TAGS.ACCOUNT_MENU]: 'account', [SBC_TAGS.STEP_FLOW_MODAL]: 'account',
  [SBC_TAGS.AVATAR_PICKER]: 'account', [SBC_TAGS.BACKDROP_PICKER]: 'account',
  [SBC_TAGS.PROFILE_SWITCHER]: 'account', [SBC_TAGS.PROFILE_MANAGER]: 'account', [SBC_TAGS.PROFILE_CUSTOMIZATION]: 'account',
  [SBC_TAGS.SERVER_SWITCHER]: 'account', [SBC_TAGS.METADATA_EDITOR]: 'account', [SBC_TAGS.PAYWALL_PLANS]: 'account',
  [SBC_TAGS.SETTINGS_PANEL]: 'account', [SBC_TAGS.SETTINGS_ROUTER]: 'account', [SBC_TAGS.COMPLIANCE_GATE]: 'account',
  [SBC_TAGS.ACCOUNT_MIGRATION]: 'account', [SBC_TAGS.ONBOARDING_SPLASH]: 'account', [SBC_TAGS.END_SLATE]: 'account',
  [SBC_TAGS.ERROR_SCREEN]: 'shell',
  [SBC_TAGS.VIDEO_PLAYER]: 'player', [SBC_TAGS.EPISODE_DRAWER]: 'player', [SBC_TAGS.SOURCE_LAUNCHER]: 'player',
  [SBC_TAGS.CONTENT_RATING_BUG]: 'player', [SBC_TAGS.LIVE_BADGE]: 'player', [SBC_TAGS.SKIP_BUTTON]: 'player',
  [SBC_TAGS.QOS_HUD]: 'player', [SBC_TAGS.CAST_PICKER]: 'player', [SBC_TAGS.SUBTITLE_PREVIEWER]: 'player',
  [SBC_TAGS.LIVE_COUNTDOWN]: 'live', [SBC_TAGS.LIVE_TV_GUIDE]: 'live', [SBC_TAGS.SYNCPLAY_PANEL]: 'live',
  [SBC_TAGS.BOOK_READER]: 'books',
  [SBC_TAGS.AUDIO_MINI_PLAYER]: 'music', [SBC_TAGS.MUSIC_HUB]: 'music',
  [SBC_TAGS.ADMIN_DASHBOARD]: 'admin', [SBC_TAGS.SERVER_ADMIN_CONSOLE]: 'admin', [SBC_TAGS.SETUP_WIZARD]: 'admin',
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
