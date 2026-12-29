import { ensureSharedChildEl } from './domHelpers.ts';

/** Options for rendering the `/auth` sign-in view. */
export interface SharedAuthViewOptions {
  readonly host: HTMLElement;
  readonly mode: string;
}

/** Renders the `/auth` QuickConnect, password, or device-code sign-in view. */
export const renderSharedAuthView = (options: SharedAuthViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, 'sbc-auth-gate', 'sbc-auth-gate', (el) => {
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
  ensureSharedChildEl(options.host, 'sbc-profile-customization', 'sbc-profile-customization', (el) => {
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
  ensureSharedChildEl(options.host, 'sbc-paywall-plans', 'sbc-paywall-plans', (el) => {
    Object.assign(el, { billingProvider: options.billingProvider });
  });

/** Renders the `/onboarding` first-run walkthrough splash view. */
export const renderSharedOnboardingView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, 'sbc-onboarding-splash', 'sbc-onboarding-splash', (el) => {
    Object.assign(el, { mode: 'onboarding' });
  });

/** Renders the `/migration` guest-to-account migration view. */
export const renderSharedMigrationView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, 'sbc-account-migration', 'sbc-account-migration', (el) => {
    Object.assign(el, { mode: 'migrate' });
  });

/** Renders the `/soft-register` deferred account registration prompt view. */
export const renderSharedSoftRegisterView = (host: HTMLElement): HTMLElement =>
  ensureSharedChildEl(host, 'sbc-account-migration', 'sbc-account-migration', (el) => {
    Object.assign(el, { mode: 'soft-register' });
  });

/** Options for rendering the `/tos` terms-of-service compliance gate view. */
export interface SharedTosViewOptions {
  readonly host: HTMLElement;
  readonly tosVersion?: string;
}

/** Renders the `/tos` terms-of-service acceptance compliance gate view. */
export const renderSharedTosView = (options: SharedTosViewOptions): HTMLElement =>
  ensureSharedChildEl(options.host, 'sbc-compliance-gate', 'sbc-compliance-gate', (el) => {
    Object.assign(el, { gateState: { kind: 'tos', tosVersion: options.tosVersion ?? '2026-01' } });
  });
