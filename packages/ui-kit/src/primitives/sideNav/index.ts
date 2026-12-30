export {
  renderBrandHomeHtml,
  resolveSideNavBrand,
  syncSideNavBrandAttributes,
  type ResolvedSideNavBrand,
  type SideNavBrandConfig,
} from './sideNavBrand.ts';
export { bindSideNavDomEvents, type SideNavEventCallbacks } from './sideNavEvents.ts';
export {
  CHEVRON_DOWN_SVG,
  CLOSE_ICON_SVG,
  LAB_UTILITY_SVG,
  MENU_ICON_SVG,
  PROFILE_USER_SVG,
  renderRouteIconSvg,
} from './sideNavIcons.ts';
export {
  DEFAULT_NAV_ITEMS,
  renderNavButtonHtml,
  renderSideNavMarkup,
  renderUtilityAndProfileHtml,
  type SideNavItem,
  type SideNavMarkupState,
  type SideNavProfileConfig,
  type SideNavUtilityState,
} from './sideNavMarkup.ts';
export {
  areBrandsEqual,
  areNavItemsEqual,
  areProfilesEqual,
  areUtilityStatesEqual,
  patchSideNavActivePath,
} from './sideNavPatch.ts';
export { SIDE_NAV_STYLES } from './sideNavStyles.ts';
