import { BaseElement, emitComponentEvent, ensureShadowRoot, escapeHtml, getEventDetailRecord, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import { ACCOUNT_LABEL_KEY, resolveAccountCopy, type AccountLabelKey } from '../accountCopy.ts';
import {
  ACCOUNT_UI_EVENT,
  PROFILE_CUSTOMIZATION_MODE,
  type ProfileCustomizationMode,
} from '../accountEnums.ts';
import {
  PROFILE_AVATARS,
  PROFILE_BACKDROPS,
  computeProfileDowngradePlan,
} from './profileAssets.ts';

const copy = (key: AccountLabelKey): string => escapeHtml(resolveAccountCopy(key));

/** Mode and profile data controlling `SbcProfileCustomization` (customize, welcome, or downgrade). */
export interface ProfileCustomizationConfig {
  mode: ProfileCustomizationMode;
  profileId?: string;
  profileName?: string;
  avatarId?: string;
  backdropId?: string;
  profiles?: ReadonlyArray<{ id: string; name: string; isPrimary?: boolean }>;
  maxAllowedProfiles?: number;
}

export class SbcProfileCustomization extends BaseElement {
  private _config: ProfileCustomizationConfig = { mode: PROFILE_CUSTOMIZATION_MODE.CUSTOMIZE };
  private _pendingDeleteConfirm = false;

  set config(value: ProfileCustomizationConfig | null | undefined) {
    this._config = value && value.mode ? value : { mode: PROFILE_CUSTOMIZATION_MODE.CUSTOMIZE };
    this._pendingDeleteConfirm = false;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;
    const cfg = this._config;
    const selectedAvatar = cfg.avatarId || PROFILE_AVATARS[0]?.id || 'avatar-orbit';
    const selectedBackdrop = cfg.backdropId || PROFILE_BACKDROPS[0]?.id || 'bg-midnight';

    let bodyHtml = '';
    if (cfg.mode === PROFILE_CUSTOMIZATION_MODE.WELCOME) {
      bodyHtml = `<h3>${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_WELCOME_PREFIX)}${escapeHtml(cfg.profileName || resolveAccountCopy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_VIEWER_FALLBACK))}</h3>
        <p>${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_WELCOME_DESC)}</p>
        <button type="button" data-action="continue-welcome">${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_START_WATCHING)}</button>`;
    } else if (cfg.mode === PROFILE_CUSTOMIZATION_MODE.DOWNGRADE) {
      const profiles = cfg.profiles ?? [];
      const plan = computeProfileDowngradePlan(profiles, cfg.maxAllowedProfiles ?? 1);
      bodyHtml = `<h3>${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_DOWNGRADE_TITLE_PREFIX)}${plan.excessCount}${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_DOWNGRADE_TITLE_SUFFIX)}</h3>
        <p>${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_DOWNGRADE_DESC_PREFIX)}${plan.maxAllowed}${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_DOWNGRADE_DESC_SUFFIX)}</p>
        <div class="list">
          ${profiles
            .map((p) => {
              const canPrune = plan.removableIds.includes(p.id);
              return `<div class="row">
                <span>${escapeHtml(p.name)}${p.isPrimary ? copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_PRIMARY_SUFFIX) : ''}</span>
                ${canPrune ? `<button type="button" class="danger" data-prune="${escapeHtml(p.id)}">${copy(ACCOUNT_LABEL_KEY.SERVERS_REMOVE_CTA)}</button>` : `<span class="muted">${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_KEPT)}</span>`}
              </div>`;
            })
            .join('')}
        </div>`;
    } else {
      bodyHtml = `<h3>${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_TITLE_PREFIX)}${escapeHtml(cfg.profileName || resolveAccountCopy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_TITLE_FALLBACK))}</h3>
        <div class="label">${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_AVATAR_LABEL)}</div>
        <sbc-avatar-picker id="avatar-picker"></sbc-avatar-picker>
        <div class="label">${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_BACKDROP_LABEL)}</div>
        <sbc-backdrop-picker id="backdrop-picker"></sbc-backdrop-picker>
        <div class="actions">
          <button type="button" data-action="save">${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_SAVE_CTA)}</button>
          ${this._pendingDeleteConfirm ? '' : `<button type="button" class="danger" data-action="request-delete">${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_DELETE_CTA)}</button>`}
        </div>
        ${
          this._pendingDeleteConfirm
            ? `<sbc-confirm-dialog id="delete-confirm" prompt="${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_DELETE_PROMPT)}" confirm-label="${copy(ACCOUNT_LABEL_KEY.PROFILE_CUSTOM_DELETE_CONFIRM)}" tone="danger"></sbc-confirm-dialog>`
            : ''
        }`;
    }

    root.innerHTML = `<style>.panel{background:var(--sbc-surface,#14161d);border:1px solid var(--sbc-border-strong);border-radius:12px;padding:1.25rem;max-width:540px;color:var(--sbc-text);font-family:var(--sbc-font-sans);display:grid;gap:.75rem}
h3,p{margin:0}p{color:var(--sbc-text-secondary)}
.label{font-size:.8rem;color:var(--sbc-text-muted);font-weight:700;text-transform:uppercase}
.actions{display:flex;gap:.5rem;flex-wrap:wrap}
.list{display:grid;gap:.45rem}
.row{display:flex;justify-content:space-between;align-items:center;background:var(--sbc-surface-deep);padding:.5rem .75rem;border-radius:8px}
button{padding:.45rem .85rem;border-radius:8px;border:none;background:var(--sbc-primary,#e50914);color:var(--sbc-on-primary,#fff);font-weight:700;cursor:pointer}
.danger{background:var(--sbc-danger,#dc2626)}.muted{color:var(--sbc-text-muted);font-size:.82rem}
</style><section class="panel">${bodyHtml}</section>`;

    const avPicker = root.querySelector('#avatar-picker');
    if (avPicker) {
      Reflect.set(avPicker, 'selectedId', selectedAvatar);
      avPicker.addEventListener('sbc-avatar-select', (e) => {
        const next = readRecordString(getEventDetailRecord(e), 'avatarId');
        if (next) this._config = { ...this._config, avatarId: next };
      });
    }

    const bgPicker = root.querySelector('#backdrop-picker');
    if (bgPicker) {
      Reflect.set(bgPicker, 'selectedId', selectedBackdrop);
      bgPicker.addEventListener('sbc-backdrop-select', (e) => {
        const next = readRecordString(getEventDetailRecord(e), 'backdropId');
        if (next) this._config = { ...this._config, backdropId: next };
      });
    }

    const delConfirm = root.querySelector('#delete-confirm');
    delConfirm?.addEventListener('sbc-confirm', () => {
      emitComponentEvent(this, ACCOUNT_UI_EVENT.PROFILE_CUSTOMIZE, { action: 'delete', profileId: cfg.profileId });
    });
    delConfirm?.addEventListener('sbc-cancel', () => {
      this._pendingDeleteConfirm = false;
      this.render();
    });

    root.querySelector('button[data-action="save"]')?.addEventListener('click', () => {
      emitComponentEvent(this, ACCOUNT_UI_EVENT.PROFILE_CUSTOMIZE, {
        action: 'save', profileId: cfg.profileId, avatarId: this._config.avatarId || selectedAvatar,
        backdropId: this._config.backdropId || selectedBackdrop,
      });
    });
    root.querySelector('button[data-action="request-delete"]')?.addEventListener('click', () => {
      this._pendingDeleteConfirm = true;
      this.render();
    });

    root.querySelector('button[data-action="continue-welcome"]')?.addEventListener('click', () => {
      emitComponentEvent(this, ACCOUNT_UI_EVENT.PROFILE_CUSTOMIZE, { action: 'welcome-complete', profileId: cfg.profileId });
    });
    root.querySelectorAll('button[data-prune]').forEach((b) =>
      b.addEventListener('click', () => {
        emitComponentEvent(this, ACCOUNT_UI_EVENT.PROFILE_CUSTOMIZE, { action: 'downgrade-prune', profileId: b.getAttribute('data-prune') });
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-profile-customization': SbcProfileCustomization;
  }
}
