import { ACCOUNT_ACTION_KIND, ACCOUNT_SESSION_KIND, type AccountMenuContract } from '@openwebclient/data-types/account';
import { escapeHtml } from '@openwebclient/ui-kit/dom-utils';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy, type AccountLabelKey } from '../accountCopy.ts';
import { ACCOUNT_MENU_STYLES } from './accountMenuStyles.ts';

const copy = (key: AccountLabelKey): string => escapeHtml(resolveAccountCopy(key));

const renderSessionBadge = (sessionKind: AccountMenuContract['sessionKind']): string => {
  if (sessionKind === ACCOUNT_SESSION_KIND.AUTHENTICATED) return '';
  const label = copy(
    sessionKind === ACCOUNT_SESSION_KIND.EXPIRED ? ACCOUNT_LABEL_KEY.MENU_BADGE_EXPIRED : ACCOUNT_LABEL_KEY.MENU_BADGE_GUEST,
  );
  return `<span class="badge">${label}</span>`;
};

const renderProfilesSection = (contract: AccountMenuContract): string => {
  const profiles = contract.profiles;
  if (!profiles || profiles.length <= 1) return '';
  const rows = profiles
    .map(
      (profile) =>
        `<button type="button" role="menuitem" data-account-action="${ACCOUNT_ACTION_KIND.SWITCH_PROFILE}" data-profile-id="${escapeHtml(profile.id)}">` +
        `<span>${escapeHtml(profile.name)}</span>` +
        `${profile.active ? `<span class="active-dot" aria-label="${copy(ACCOUNT_LABEL_KEY.MENU_ACTIVE_PROFILE_ARIA)}"></span>` : ''}</button>`,
    )
    .join('');
  return `<div class="section" data-section="profiles"><div class="section-label">${copy(ACCOUNT_LABEL_KEY.MENU_SWITCH_PROFILE)}</div>${rows}</div>`;
};

const renderLinksSection = (contract: AccountMenuContract): string => {
  if (contract.links.length === 0) return '';
  const rows = contract.links
    .map(
      (link) =>
        `<button type="button" role="menuitem" data-account-action="${ACCOUNT_ACTION_KIND.NAVIGATE}" data-target-path="${escapeHtml(link.path)}">${escapeHtml(link.label)}</button>`,
    )
    .join('');
  return `<div class="section" data-section="links">${rows}</div>`;
};

/** Builds the complete Shadow DOM markup for `<sbc-account-menu>` from an `AccountMenuContract`. */
export const renderAccountMenuMarkup = (contract: AccountMenuContract | null): string => {
  if (!contract) return `<style>${ACCOUNT_MENU_STYLES}</style>`;

  const initials = (contract.identity.initials || contract.identity.displayName.slice(0, 2) || 'OC').toUpperCase();
  const primary = contract.primaryAction;
  const versionAttr = contract.appVersion ? ` version="${escapeHtml(contract.appVersion)}"` : '';

  return `<style>${ACCOUNT_MENU_STYLES}</style><div class="menu" role="menu" aria-label="${copy(ACCOUNT_LABEL_KEY.MENU_ARIA)}">` +
    `<div class="header"><div class="avatar" aria-hidden="true">${escapeHtml(initials.slice(0, 2))}</div>` +
    `<div class="identity"><div class="name-row"><span class="name">${escapeHtml(contract.identity.displayName)}</span>${renderSessionBadge(contract.sessionKind)}</div>` +
    `${contract.identity.subtitle ? `<div class="subtitle">${escapeHtml(contract.identity.subtitle)}</div>` : ''}</div></div>` +
    `${renderProfilesSection(contract)}<div class="section" data-section="primary">` +
    `<button type="button" role="menuitem" class="primary-cta" data-account-action="${escapeHtml(primary.kind)}"${primary.targetPath ? ` data-target-path="${escapeHtml(primary.targetPath)}"` : ''}${primary.profileId ? ` data-profile-id="${escapeHtml(primary.profileId)}"` : ''}>${escapeHtml(primary.label)}</button></div>` +
    `${renderLinksSection(contract)}<div class="footer"><slot name="version"><sbc-app-version${versionAttr}></sbc-app-version></slot></div></div>`;
};
