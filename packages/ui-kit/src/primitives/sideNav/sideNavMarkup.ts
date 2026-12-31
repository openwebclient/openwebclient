import { SIDE_NAV_PROFILE_MODE, type SideNavProfileMode } from '@openwebclient/data-types/account';
import type { SbcThemeMode } from '@openwebclient/ui-tokens';
import { escapeHtml } from '#domUtils';
import {
  CHEVRON_DOWN_SVG,
  CLOSE_ICON_SVG,
  LAB_UTILITY_SVG,
  MENU_ICON_SVG,
  PROFILE_USER_SVG,
  renderRouteIconSvg,
} from './sideNavIcons.ts';

import { renderBrandHomeHtml, type ResolvedSideNavBrand } from './sideNavBrand.ts';
export type { ResolvedSideNavBrand, SideNavBrandConfig } from './sideNavBrand.ts';

/** Route path and label entry rendered as a navigation destination in `SbcSideNav`. */
export interface SideNavItem {
  path: string;
  label: string;
}

/** Consolidated Appearance & Developer Tools utility menu state rendered by `SbcSideNav`. */
export interface SideNavUtilityState {
  enabled?: boolean;
  themeMode?: SbcThemeMode;
  inspectorOpen?: boolean;
  devToolsOpen?: boolean;
}

/** Profile shortcut rendered as a circular avatar button in the top/mobile navigation bar. */
export interface SideNavProfileConfig {
  label: string;
  initials?: string;
  path: string;
  mode?: SideNavProfileMode;
}

/** Default navigation routes rendered when no custom `items` array is supplied. */
export const DEFAULT_NAV_ITEMS: ReadonlyArray<SideNavItem> = Object.freeze([
  { path: '/', label: 'Home' },
  { path: '/browse', label: 'Browse' },
  { path: '/open-media', label: 'Open Media' },
  { path: '/search', label: 'Search' },
  { path: '/watchlist', label: 'Watchlist' },
  { path: '/settings', label: 'Settings' },
]);

/** Renders a single route navigation button with monochrome icon and active-page aria state. */
export const renderNavButtonHtml = (item: SideNavItem, activePath: string): string => {
  const isActive = item.path === activePath;
  const ico = renderRouteIconSvg(item.path);

  return (
    `<button type="button" class="${isActive ? 'active' : ''}" ` +
    `aria-current="${isActive ? 'page' : 'false'}" data-path="${escapeHtml(item.path)}">` +
    `<span class="ico">${ico}</span><span class="lbl">${escapeHtml(item.label)}</span></button>`
  );
};

/** Renders the consolidated Theme/Inspector/DevTools utility dropdown and Profile avatar shortcut. */
export const renderUtilityAndProfileHtml = (
  utility: SideNavUtilityState | null,
  profile: SideNavProfileConfig | null,
  utilityOpen: boolean,
  compactLabel = false,
): string => {
  const themeLabel = utility?.themeMode === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme';
  const utilityHtml = utility?.enabled
    ? `<div class="utility-wrap" data-open="${utilityOpen ? 'true' : 'false'}">
        <button type="button" class="utility-toggle" data-utility-toggle="true" aria-expanded="${utilityOpen ? 'true' : 'false'}" aria-label="Appearance and Developer Tools" title="Theme, Layout Inspector &amp; DevTools">
          ${LAB_UTILITY_SVG}${compactLabel ? '' : '<span class="util-lbl">Lab</span>'}${compactLabel ? '' : CHEVRON_DOWN_SVG}
        </button>
        <div class="utility-panel" role="menu" aria-label="Appearance and Developer Tools">
          <button type="button" role="menuitem" class="utility-item" data-utility-action="toggle-theme">${escapeHtml(themeLabel)}</button>
          <button type="button" role="menuitem" class="utility-item${utility.inspectorOpen ? ' active' : ''}" data-utility-action="toggle-inspector">Layout Inspector</button>
          <button type="button" role="menuitem" class="utility-item${utility.devToolsOpen ? ' active' : ''}" data-utility-action="toggle-devtools">Developer Tools (Shift+D)</button>
        </div>
      </div>`
    : '';

  const profileHtml = profile
    ? `<button type="button" class="profile-btn" data-profile-path="${escapeHtml(profile.path)}"${profile.mode === SIDE_NAV_PROFILE_MODE.MENU ? ` data-profile-mode="${SIDE_NAV_PROFILE_MODE.MENU}" aria-haspopup="menu"` : ''} aria-label="Profile: ${escapeHtml(profile.label)}" title="${escapeHtml(profile.label)}">${profile.initials ? `<span class="profile-initials">${escapeHtml(profile.initials.slice(0, 2).toUpperCase())}</span>` : PROFILE_USER_SVG}</button>`
    : '';

  return `${utilityHtml}${profileHtml}`;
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
}

/** Builds the complete Shadow DOM markup for `<sbc-side-nav>` across top-bar, rail, drawer, and bottom-bar layouts. */
export const renderSideNavMarkup = (s: SideNavMarkupState): string => {
  const overflowHasActive = s.overflowItems.some((item) => item.path === s.activePath);
  const desktopUtilities = renderUtilityAndProfileHtml(s.utilityState, s.profile, s.utilityOpen, false);
  const mobileUtilities = renderUtilityAndProfileHtml(s.utilityState, s.profile, s.utilityOpen, true);
  const mobileBrandHtml = s.brand.hideBrand ? '' : renderBrandHomeHtml(s.brand, false);
  const navBrandHtml = s.brand.hideBrand
    ? `<div class="brand brand-hidden"><button type="button" class="close-btn" data-nav-close="true" aria-label="Close navigation menu">${CLOSE_ICON_SVG}</button></div>`
    : `<div class="brand"><slot name="brand">${renderBrandHomeHtml(s.brand, true)}</slot><button type="button" class="close-btn" data-nav-close="true" aria-label="Close navigation menu">${CLOSE_ICON_SVG}</button></div>`;

  return `
    <style>${s.styles}</style>
    <div class="mobile-bar">
      <div class="mobile-start">
        <button type="button" class="menu-btn" data-nav-toggle="true" aria-expanded="${s.menuOpen ? 'true' : 'false'}" aria-controls="sbc-primary-nav" aria-label="${s.menuOpen ? 'Close navigation menu' : 'Open navigation menu'}">${MENU_ICON_SVG}<span>Menu</span></button>
        ${mobileBrandHtml}
      </div>
      <div class="mobile-end">
        <span class="mobile-active-pill">${escapeHtml(s.activeLabel)}</span>
        ${mobileUtilities}
      </div>
    </div>
    <div class="drawer-backdrop" data-nav-backdrop="true" aria-hidden="true"></div>
    <nav id="sbc-primary-nav" aria-label="Primary Navigation">
      ${navBrandHtml}
      <div class="nav-links">
        ${s.primaryItems.map((item) => renderNavButtonHtml(item, s.activePath)).join('')}
        ${
          s.overflowItems.length > 0
            ? `<div class="more-wrap" data-open="${s.moreOpen ? 'true' : 'false'}">
                <button type="button" class="more-toggle ${overflowHasActive ? 'active' : ''}" data-more-toggle="true" aria-expanded="${s.moreOpen ? 'true' : 'false'}">
                  <span>More</span>${CHEVRON_DOWN_SVG}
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
