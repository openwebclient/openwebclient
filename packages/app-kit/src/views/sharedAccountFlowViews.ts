import { ensureSharedChildEl } from './domHelpers.ts';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Options for rendering the `/auth` sign-in view. */
export interface SharedAuthViewOptions {
  readonly host: HTMLElement;
  readonly mode: string;
}

/** Renders the `/auth` QuickConnect, password, or device-code sign-in view. */
export const renderSharedAuthView = (options: SharedAuthViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.AUTH_GATE, SBC_TAGS.AUTH_GATE, (el) => {
    Object.assign(el, { mode: options.mode });
  });

/** Options for rendering the `/profile-customize` editor view. */
export interface SharedProfileCustomizeViewOptions {
  readonly host: HTMLElement;
  readonly profileId?: string;
  readonly profileName: string;
  readonly profiles: ReadonlyArray<{ readonly id: string; readonly name: string; readonly isPrimary?: boolean }>;
}

/** Renders the `/profile-customize` avatar, name, and primary profile editor view. */
export const renderSharedProfileCustomizeView = (options: SharedProfileCustomizeViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.PROFILE_CUSTOMIZATION, SBC_TAGS.PROFILE_CUSTOMIZATION, (el) => {
    Object.assign(el, {
      config: {
        mode: 'customize',
        ...(options.profileId !== undefined ? { profileId: options.profileId } : {}),
        profileName: options.profileName,
        profiles: [...options.profiles],
      },
    });
  });

/** Options for rendering the `/plans` subscription checkout view. */
export interface SharedPlansViewOptions {
  readonly host: HTMLElement;
  readonly billingProvider: string;
}

/** Renders the `/plans` OTT subscription and IAP checkout plans view. */
export const renderSharedPlansView = (options: SharedPlansViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.PAYWALL_PLANS, SBC_TAGS.PAYWALL_PLANS, (el) => {
    Object.assign(el, { billingProvider: options.billingProvider });
  });

/** Renders the `/onboarding` first-run walkthrough splash view. */
export const renderSharedOnboardingView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, SBC_TAGS.ONBOARDING_SPLASH, SBC_TAGS.ONBOARDING_SPLASH, (el) => {
    Object.assign(el, { mode: 'onboarding' });
  });

/** Renders the `/migration` guest-to-account migration view. */
export const renderSharedMigrationView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, SBC_TAGS.ACCOUNT_MIGRATION, SBC_TAGS.ACCOUNT_MIGRATION, (el) => {
    Object.assign(el, { mode: 'migrate' });
  });

/** Renders the `/soft-register` deferred account registration prompt view. */
export const renderSharedSoftRegisterView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, SBC_TAGS.ACCOUNT_MIGRATION, SBC_TAGS.ACCOUNT_MIGRATION, (el) => {
    Object.assign(el, { mode: 'soft-register' });
  });

/** Options for rendering the `/tos` terms-of-service compliance gate view. */
export interface SharedTosViewOptions {
  readonly host: HTMLElement;
  readonly tosVersion?: string;
}

/** Renders the `/tos` terms-of-service acceptance compliance gate view. */
export const renderSharedTosView = (options: SharedTosViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, SBC_TAGS.COMPLIANCE_GATE, SBC_TAGS.COMPLIANCE_GATE, (el) => {
    Object.assign(el, { gateState: { kind: 'tos', tosVersion: options.tosVersion ?? '2026-01' } });
  });
