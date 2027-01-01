import { SIDE_NAV_PROFILE_MODE, type SideNavProfileMode } from '@openwebclient/data-types/account';
import type { SbcThemeMode } from '@openwebclient/ui-tokens';
import { escapeHtml } from '#domUtils';
import { LAB_UTILITY_SVG, CHEVRON_DOWN_SVG, PROFILE_USER_SVG } from './sideNavIcons.ts';
import { NAV_LABEL_KEY, resolveNavLabel, type NavLabelTranslator } from './navCopy.ts';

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

/** Renders the consolidated Theme/Inspector/DevTools utility dropdown and Profile avatar shortcut. */
export const renderUtilityAndProfileHtml = (
  utility: SideNavUtilityState | null,
  profile: SideNavProfileConfig | null,
  utilityOpen: boolean,
  compactLabel = false,
  t?: NavLabelTranslator,
): string => {
  const themeLabel = resolveNavLabel(
    utility?.themeMode === 'light' ? NAV_LABEL_KEY.THEME_TO_DARK : NAV_LABEL_KEY.THEME_TO_LIGHT,
    t,
  );
  const utilityAria = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.UTILITY_ARIA, t));
  const utilityTitle = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.UTILITY_TITLE, t));

  const utilityLab = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.UTILITY_LAB, t));
  const inspectorLabel = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.LAYOUT_INSPECTOR, t));
  const devToolsLabel = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.DEVELOPER_TOOLS, t));
  const profilePrefix = escapeHtml(resolveNavLabel(NAV_LABEL_KEY.PROFILE_ARIA_PREFIX, t));

  const utilityHtml = utility?.enabled
    ? `<div class="utility-wrap" data-open="${utilityOpen ? 'true' : 'false'}">
        <button type="button" class="utility-toggle" data-utility-toggle="true" aria-expanded="${utilityOpen ? 'true' : 'false'}" aria-label="${utilityAria}" title="${utilityTitle}">
          ${LAB_UTILITY_SVG}${compactLabel ? '' : `<span class="util-lbl">${utilityLab}</span>`}${compactLabel ? '' : CHEVRON_DOWN_SVG}
        </button>
        <div class="utility-panel" role="menu" aria-label="${utilityAria}">
          <button type="button" role="menuitem" class="utility-item" data-utility-action="toggle-theme">${escapeHtml(themeLabel)}</button>
          <button type="button" role="menuitem" class="utility-item${utility.inspectorOpen ? ' active' : ''}" data-utility-action="toggle-inspector">${inspectorLabel}</button>
          <button type="button" role="menuitem" class="utility-item${utility.devToolsOpen ? ' active' : ''}" data-utility-action="toggle-devtools">${devToolsLabel}</button>
        </div>
      </div>`
    : '';

  const profileHtml = profile
    ? `<button type="button" class="profile-btn" data-profile-path="${escapeHtml(profile.path)}"${profile.mode === SIDE_NAV_PROFILE_MODE.MENU ? ` data-profile-mode="${SIDE_NAV_PROFILE_MODE.MENU}" aria-haspopup="menu"` : ''} aria-label="${profilePrefix} ${escapeHtml(profile.label)}" title="${escapeHtml(profile.label)}">${profile.initials ? `<span class="profile-initials">${escapeHtml(profile.initials.slice(0, 2).toUpperCase())}</span>` : PROFILE_USER_SVG}</button>`
    : '';

  return `${utilityHtml}${profileHtml}`;
};
