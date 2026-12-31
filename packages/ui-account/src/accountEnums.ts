import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Closed-world server flavor discriminators for `SavedServerRecord`. */
export const SERVER_FLAVOR = Object.freeze({ JELLYFIN: 'jellyfin', OTT: 'ott' } as const);
export type ServerFlavor = (typeof SERVER_FLAVOR)[keyof typeof SERVER_FLAVOR];
export const SERVER_FLAVORS: readonly ServerFlavor[] = freezeEnumValues(SERVER_FLAVOR);
export const isServerFlavor = createEnumGuard(SERVER_FLAVORS);

/** Closed-world connection & authentication lifecycle phases for `SbcServerSwitcher`. */
export const CONNECTION_STEP_PHASE = Object.freeze({
  DISCONNECTED: 'disconnected',
  PROBING: 'probing',
  CONNECTED: 'connected',
  AUTHENTICATING: 'authenticating',
  AUTHENTICATED: 'authenticated',
} as const);
export type ConnectionStepPhase = (typeof CONNECTION_STEP_PHASE)[keyof typeof CONNECTION_STEP_PHASE];
export const CONNECTION_STEP_PHASES: readonly ConnectionStepPhase[] = freezeEnumValues(CONNECTION_STEP_PHASE);
export const isConnectionStepPhase = createEnumGuard(CONNECTION_STEP_PHASES);

/** Closed-world modes for `<sbc-profile-customization>`. */
export const PROFILE_CUSTOMIZATION_MODE = Object.freeze({
  CUSTOMIZE: 'customize',
  WELCOME: 'welcome',
  DOWNGRADE: 'downgrade',
} as const);
export type ProfileCustomizationMode = (typeof PROFILE_CUSTOMIZATION_MODE)[keyof typeof PROFILE_CUSTOMIZATION_MODE];
export const PROFILE_CUSTOMIZATION_MODES: readonly ProfileCustomizationMode[] = freezeEnumValues(PROFILE_CUSTOMIZATION_MODE);
export const isProfileCustomizationMode = createEnumGuard(PROFILE_CUSTOMIZATION_MODES);

/** Closed-world modes for `<sbc-account-migration>`. */
export const ACCOUNT_MIGRATION_MODE = Object.freeze({
  MIGRATE: 'migrate',
  SOFT_REGISTER: 'soft-register',
  SSO: 'sso',
} as const);
export type AccountMigrationMode = (typeof ACCOUNT_MIGRATION_MODE)[keyof typeof ACCOUNT_MIGRATION_MODE];
export const ACCOUNT_MIGRATION_MODES: readonly AccountMigrationMode[] = freezeEnumValues(ACCOUNT_MIGRATION_MODE);
export const isAccountMigrationMode = createEnumGuard(ACCOUNT_MIGRATION_MODES);

/** Closed-world tabs for `<sbc-server-admin-console>`. */
export const ADMIN_CONSOLE_TAB = Object.freeze({
  OVERVIEW: 'overview',
  USERS: 'users',
  STREAMS: 'streams',
  TRANSCODING: 'transcoding',
  PLUGINS: 'plugins',
  TASKS: 'tasks',
  APIKEYS: 'apikeys',
  LOGS: 'logs',
} as const);
export type AdminConsoleTab = (typeof ADMIN_CONSOLE_TAB)[keyof typeof ADMIN_CONSOLE_TAB];
export const ADMIN_CONSOLE_TABS: readonly AdminConsoleTab[] = freezeEnumValues(ADMIN_CONSOLE_TAB);
export const isAdminConsoleTab = createEnumGuard(ADMIN_CONSOLE_TABS);

/** Closed-world hardware acceleration modes for `<sbc-server-admin-console>`. */
export const HW_ACCELERATION_MODE = Object.freeze({
  NONE: 'none',
  VAAPI: 'vaapi',
  NVENC: 'nvenc',
  QSV: 'qsv',
  VIDEOTOOLBOX: 'videotoolbox',
} as const);
export type HwAccelerationMode = (typeof HW_ACCELERATION_MODE)[keyof typeof HW_ACCELERATION_MODE];
export const HW_ACCELERATION_MODES: readonly HwAccelerationMode[] = freezeEnumValues(HW_ACCELERATION_MODE);
export const isHwAccelerationMode = createEnumGuard(HW_ACCELERATION_MODES);

/** Canonical custom events emitted by `@openwebclient/ui-account` components. */
export const ACCOUNT_UI_EVENT = Object.freeze({
  AUTH_SUBMIT: 'sbc-auth-submit',
  AVATAR_SELECT: 'sbc-avatar-select',
  BACKDROP_SELECT: 'sbc-backdrop-select',
  PROFILE_SELECT: 'sbc-profile-select',
  PROFILE_CUSTOMIZE: 'sbc-profile-customize',
  SETTING_CHANGE: 'sbc-setting-change',
  METADATA_ACTION: 'sbc-metadata-action',
  ADMIN_ACTION: 'sbc-admin-action',
  ADMIN_CONSOLE_ACTION: 'sbc-admin-console-action',
  WIZARD_COMPLETE: 'sbc-wizard-complete',
  ACCOUNT_MIGRATION: 'sbc-account-migration',
  COMPLIANCE_ACTION: 'sbc-compliance-action',
  ONBOARDING_ACTION: 'sbc-onboarding-action',
  PLAN_SELECT: 'sbc-plan-select',
  IAP_CHECKOUT: 'sbc-iap-checkout',
  IAP_RESTORE: 'sbc-iap-restore',
  PROFILE_MANAGE: 'sbc-profile-manage',
  PIN_VERIFY: 'sbc-pin-verify',
  SETTINGS_TAB_CHANGE: 'sbc-settings-tab-change',
  PRIVACY_ACTION: 'sbc-privacy-action',
} as const);
