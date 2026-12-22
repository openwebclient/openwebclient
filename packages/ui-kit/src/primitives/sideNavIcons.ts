import { escapeHtml } from '../domUtils.ts';

/** Route path and label entry rendered as a navigation destination in `SbcSideNav`. */
export interface SideNavItem {
  path: string;
  label: string;
}

/** Consolidated Appearance & Developer Tools utility menu state rendered by `SbcSideNav`. */
export interface SideNavUtilityState {
  enabled?: boolean;
  themeMode?: 'dark' | 'light';
  inspectorOpen?: boolean;
  devToolsOpen?: boolean;
}

/** Profile shortcut rendered as a circular avatar button in the top/mobile navigation bar. */
export interface SideNavProfileConfig {
  label: string;
  initials?: string;
  path: string;
}

/** Default navigation routes rendered when no custom `items` array is supplied. */
export const DEFAULT_NAV_ITEMS: ReadonlyArray<SideNavItem> = Object.freeze([
  { path: '/', label: 'Home' },
  { path: '/browse', label: 'Browse' },
  { path: '/source', label: 'Open Media' },
  { path: '/search', label: 'Search' },
  { path: '/watchlist', label: 'Watchlist' },
  { path: '/settings', label: 'Settings' },
]);

function svgIcon(body: string, size = 18): string {
  return (
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ` +
    `stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
    `${body}</svg>`
  );
}

const ROUTE_SVG_PATHS: Readonly<Record<string, string>> = Object.freeze({
  '/': '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  '/browse': '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  '/source': '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  '/books': '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5V21"/>',
  '/player': '<polygon points="7 4 20 12 7 20 7 4"/>',
  '/search': '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  '/watchlist': '<path d="M6 4h12v17l-6-4-6 4z"/>',
  '/history': '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.8 1.8"/>',
  '/live-tv': '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8"/><path d="M9 3l3 3 3-3"/>',
  '/libraries': '<path d="M4 19h16"/><path d="M6 5v14"/><path d="M11 5v14"/><path d="M16 5l3 14"/>',
  '/profiles': '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  '/downloads': '<path d="M12 4v11"/><path d="m7.5 11.5 4.5 4.5 4.5-4.5"/><path d="M4 20h16"/>',
  '/syncplay': '<circle cx="9" cy="9" r="3"/><circle cx="16.5" cy="10" r="2.5"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M14.5 19a4.5 4.5 0 0 1 6.5-3.5"/>',
  '/cast': '<path d="M3 18h.01"/><path d="M3 14a4 4 0 0 1 4 4"/><path d="M3 10a8 8 0 0 1 8 8"/><path d="M3 7V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/>',
  '/plans': '<polygon points="12 3 15 9 21 9.8 16.5 14 17.7 20 12 17 6.3 20 7.5 14 3 9.8 9 9 12 3"/>',
  '/settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1z"/>',
  '/admin': '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.9-2.9z"/>',
});

/** Renders a crisp monochrome 1.75px-stroke SVG icon for a navigation route path. */
export function renderRouteIconSvg(path: string): string {
  const body = ROUTE_SVG_PATHS[path] ?? '<circle cx="12" cy="12" r="3.5"/>';
  return svgIcon(body, 17);
}

/** Monochrome menu hamburger icon for mobile drawer toggles. */
export const MENU_ICON_SVG = svgIcon('<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>', 18);

/** Monochrome close icon for dismissing mobile drawers. */
export const CLOSE_ICON_SVG = svgIcon('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', 17);

/** Monochrome chevron-down icon for the desktop top-bar overflow menu. */
export const CHEVRON_DOWN_SVG = svgIcon('<path d="m6 9 6 6 6-6"/>', 15);

/** Monochrome sliders icon for the consolidated Appearance & Lab menu. */
export const LAB_UTILITY_SVG = svgIcon(
  '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2"/>' +
    '<line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/>' +
    '<line x1="4" y1="17" x2="20" y2="17"/><circle cx="11" cy="17" r="2"/>',
  16,
);

/** Monochrome user silhouette icon for the profile shortcut button. */
export const PROFILE_USER_SVG = svgIcon('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>', 16);

/** Renders a single route navigation button with monochrome icon and active-page aria state. */
export function renderNavButtonHtml(item: SideNavItem, activePath: string): string {
  const isActive = item.path === activePath;
  const ico = renderRouteIconSvg(item.path);

  return (
    `<button type="button" class="${isActive ? 'active' : ''}" ` +
    `aria-current="${isActive ? 'page' : 'false'}" data-path="${escapeHtml(item.path)}">` +
    `<span class="ico">${ico}</span><span class="lbl">${escapeHtml(item.label)}</span></button>`
  );
}

/** Renders the consolidated Theme/Inspector/DevTools utility dropdown and Profile avatar shortcut. */
export function renderUtilityAndProfileHtml(
  utility: SideNavUtilityState | null,
  profile: SideNavProfileConfig | null,
  utilityOpen: boolean,
  compactLabel = false,
): string {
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
    ? `<button type="button" class="profile-btn" data-profile-path="${escapeHtml(profile.path)}" aria-label="Profile: ${escapeHtml(profile.label)}" title="${escapeHtml(profile.label)}">${profile.initials ? `<span class="profile-initials">${escapeHtml(profile.initials.slice(0, 2).toUpperCase())}</span>` : PROFILE_USER_SVG}</button>`
    : '';

  return `${utilityHtml}${profileHtml}`;
}
