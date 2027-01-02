import { escapeHtml } from '#domUtils';
import {
  CHEVRON_DOWN_SVG,
  CLOSE_ICON_SVG,
  MENU_ICON_SVG,
  renderRouteIconSvg,
} from './sideNavIcons.ts';
import {
  DEFAULT_NAV_LABELS,
  NAV_LABEL_KEY,
  resolveNavLabel,
  type NavLabelTranslator,
} from './navCopy.ts';
import { renderBrandHomeHtml, type ResolvedSideNavBrand } from './sideNavBrand.ts';
import {
  renderUtilityAndProfileHtml,
  type SideNavProfileConfig,
  type SideNavUtilityState,
} from './sideNavUtility.ts';

export type { ResolvedSideNavBrand, SideNavBrandConfig } from './sideNavBrand.ts';
export { renderUtilityAndProfileHtml, type SideNavProfileConfig, type SideNavUtilityState } from './sideNavUtility.ts';

/** Route path and label entry rendered as a navigation destination in `SbcSideNav`. */
export interface SideNavItem {
  path: string;
  label: string;
  readonly iconSvg?: string;
}

/** Default navigation routes rendered when no custom `items` array is supplied. */
export const DEFAULT_NAV_ITEMS: ReadonlyArray<SideNavItem> = Object.freeze([
  { path: '/', label: DEFAULT_NAV_LABELS[NAV_LABEL_KEY.HOME] },
  { path: '/browse', label: DEFAULT_NAV_LABELS[NAV_LABEL_KEY.BROWSE] },
  { path: '/open-media', label: DEFAULT_NAV_LABELS[NAV_LABEL_KEY.OPEN_MEDIA] },
  { path: '/search', label: DEFAULT_NAV_LABELS[NAV_LABEL_KEY.SEARCH] },
  { path: '/watchlist', label: DEFAULT_NAV_LABELS[NAV_LABEL_KEY.WATCHLIST] },
  { path: '/settings', label: DEFAULT_NAV_LABELS[NAV_LABEL_KEY.SETTINGS] },
]);

/** Renders a single route navigation button with monochrome icon and active-page aria state. */
export const renderNavButtonHtml = (item: SideNavItem, activePath: string): string => {
  const isActive = item.path === activePath;
  const ico = item.iconSvg ?? renderRouteIconSvg(item.path);

  return (
    `<button type="button" class="${isActive ? 'active' : ''}" ` +
    `aria-current="${isActive ? 'page' : 'false'}" data-path="${escapeHtml(item.path)}">` +
    `<span class="ico">${ico}</span><span class="lbl">${escapeHtml(item.label)}</span></button>`
  );
};

/** Input snapshot required to render the full Shadow DOM markup for `<sbc-side-nav>`. */
export interface SideNavMarkupState {
  readonly styles: string;
  readonly brand: ResolvedSideNavBrand;
  readonly activePath: string;
  readonly activeLabel: string;
  readonly primaryItems: ReadonlyArray<SideNavItem>;
  readonly overflowItems: ReadonlyArray<SideNavItem>;
  readonly menuOpen: boolean;
  readonly moreOpen: boolean;
  readonly utilityOpen: boolean;
  readonly utilityState: SideNavUtilityState | null;
  readonly profile: SideNavProfileConfig | null;
  readonly t?: NavLabelTranslator;
}

/** Builds the complete Shadow DOM markup for `<sbc-side-nav>` across top-bar, rail, drawer, and bottom-bar layouts. */
export const renderSideNavMarkup = (s: SideNavMarkupState): string => {
  const overflowHasActive = s.overflowItems.some((item) => item.path === s.activePath);
  const desktopUtilities = renderUtilityAndProfileHtml(s.utilityState, s.profile, s.utilityOpen, false, s.t);
  const mobileUtilities = renderUtilityAndProfileHtml(s.utilityState, s.profile, s.utilityOpen, true, s.t);

  const closeMenuAria = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.CLOSE_MENU_ARIA, s.t));
  const openMenuAria = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.OPEN_MENU_ARIA, s.t));
  const primaryNavAria = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.PRIMARY_NAV_ARIA, s.t));

  const menuLabel = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.MENU, s.t));
  const moreLabel = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.MORE, s.t));
  const mobileBrandHtml = s.brand.hideBrand ? '' : renderBrandHomeHtml(s.brand, false);

  const navBrandHtml = s.brand.hideBrand
    ? `<div class="brand brand-hidden"><button type="button" class="close-btn" data-nav-close="true" aria-label="${closeMenuAria}">${CLOSE_ICON_SVG}</button></div>`
    : `<div class="brand"><slot name="brand">${renderBrandHomeHtml(s.brand, true)}</slot><button type="button" class="close-btn" data-nav-close="true" aria-label="${closeMenuAria}">${CLOSE_ICON_SVG}</button></div>`;

  return `
    <style>${s.styles}</style>
    <div class="mobile-bar">
      <div class="mobile-start">
        <button type="button" class="menu-btn" data-nav-toggle="true" aria-expanded="${s.menuOpen ? 'true' : 'false'}" aria-controls="sbc-primary-nav" aria-label="${s.menuOpen ? closeMenuAria : openMenuAria}">${MENU_ICON_SVG}<span>${menuLabel}</span></button>
        ${mobileBrandHtml}
      </div>
      <div class="mobile-end">
        <span class="mobile-active-pill">${escapeHtml(s.activeLabel)}</span>
        ${mobileUtilities}
      </div>
    </div>
    <div class="drawer-backdrop" data-nav-backdrop="true" aria-hidden="true"></div>
    <nav id="sbc-primary-nav" aria-label="${primaryNavAria}">
      ${navBrandHtml}
      <div class="nav-links">
        ${s.primaryItems.map((item) => renderNavButtonHtml(item, s.activePath)).join('')}
        ${
          s.overflowItems.length > 0
            ? `<div class="more-wrap" data-open="${s.moreOpen ? 'true' : 'false'}">
                <button type="button" class="more-toggle ${overflowHasActive ? 'active' : ''}" data-more-toggle="true" aria-expanded="${s.moreOpen ? 'true' : 'false'}">
                  <span>${moreLabel}</span>${CHEVRON_DOWN_SVG}
                </button>
                <div class="more-panel" role="menu">
                  ${s.overflowItems.map((item) => renderNavButtonHtml(item, s.activePath)).join('')}
                </div>
              </div>`
            : ''
        }
      </div>
      <div class="actions-slot"><slot name="actions"></slot>${desktopUtilities}</div>
    </nav>
  `;
};
