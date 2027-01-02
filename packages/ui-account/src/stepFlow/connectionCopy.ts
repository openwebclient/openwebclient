import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Typed i18n label keys for stepped backend connection and Jellyfin auth flow plugins. */
export const CONNECTION_LABEL_KEY = Object.freeze({
  FLOW_TITLE: 'connection.flow.title',
  PROVIDER_JELLYFIN: 'connection.provider.jellyfin',
  PROVIDER_OPENCLIENT_OTT: 'connection.provider.openclientOtt',
  PROVIDER_LOCAL_MOCK: 'connection.provider.localMock',
  LAYER_SELF_HOSTED: 'connection.layer.selfHosted',
  LAYER_HTTPS_OTT: 'connection.layer.httpsOtt',
  LAYER_LOCAL_MOCK: 'connection.layer.localMock',
  STEP_LAYER_TITLE: 'connection.step.layer.title',
  STEP_LAYER_SUBTITLE: 'connection.step.layer.subtitle',
  STEP_LAYER_FIELD_LABEL: 'connection.step.layer.fieldLabel',
  STEP_LAYER_ERROR: 'connection.step.layer.error',
  STEP_PROVIDER_TITLE: 'connection.step.provider.title',
  STEP_PROVIDER_FIELD_LABEL: 'connection.step.provider.fieldLabel',
  STEP_PROVIDER_ERROR: 'connection.step.provider.error',
  STEP_SERVER_TITLE: 'connection.step.server.title',
  STEP_SERVER_CTA: 'connection.step.server.cta',
  STEP_SERVER_FIELD_LABEL: 'connection.step.server.fieldLabel',
  STEP_SERVER_PLACEHOLDER: 'connection.step.server.placeholder',
  STEP_SERVER_ERROR: 'connection.step.server.error',
  STEP_AUTH_TITLE: 'connection.step.auth.title',
  STEP_AUTH_CTA: 'connection.step.auth.cta',
  STEP_AUTH_METHOD_LABEL: 'connection.step.auth.methodLabel',
  STEP_AUTH_METHOD_PASSWORD: 'connection.step.auth.methodPassword',
  STEP_AUTH_METHOD_QUICK_CONNECT: 'connection.step.auth.methodQuickConnect',
  STEP_AUTH_USERNAME_LABEL: 'connection.step.auth.usernameLabel',
  STEP_AUTH_USERNAME_PLACEHOLDER: 'connection.step.auth.usernamePlaceholder',
  STEP_AUTH_USERNAME_ERROR: 'connection.step.auth.usernameError',
  STEP_AUTH_PASSWORD_LABEL: 'connection.step.auth.passwordLabel',
  STEP_AUTH_PASSWORD_PLACEHOLDER: 'connection.step.auth.passwordPlaceholder',
  CTA_CONTINUE: 'connection.cta.continue',
  JELLYFIN_FLOW_TITLE: 'connection.jellyfin.flowTitle',
  JELLYFIN_SERVER_TITLE: 'connection.jellyfin.serverTitle',
  JELLYFIN_SERVER_SUBTITLE: 'connection.jellyfin.serverSubtitle',
  JELLYFIN_SERVER_LABEL: 'connection.jellyfin.serverLabel',
  JELLYFIN_SERVER_ERROR: 'connection.jellyfin.serverError',
  JELLYFIN_METHOD_TITLE: 'connection.jellyfin.methodTitle',
  JELLYFIN_METHOD_SUBTITLE: 'connection.jellyfin.methodSubtitle',
  JELLYFIN_METHOD_LABEL: 'connection.jellyfin.methodLabel',
  JELLYFIN_METHOD_ERROR: 'connection.jellyfin.methodError',
  JELLYFIN_AUTH_SUBTITLE: 'connection.jellyfin.authSubtitle',
  JELLYFIN_TARGET_SERVER_LABEL: 'connection.jellyfin.targetServerLabel',
  JELLYFIN_QC_UNCONFIGURED: 'connection.jellyfin.qcUnconfigured',
} as const);

export type ConnectionLabelKey = (typeof CONNECTION_LABEL_KEY)[keyof typeof CONNECTION_LABEL_KEY];
export const CONNECTION_LABEL_KEYS: readonly ConnectionLabelKey[] = freezeEnumValues(CONNECTION_LABEL_KEY);
export const isConnectionLabelKey = createEnumGuard(CONNECTION_LABEL_KEYS);

/** Optional translator callback for step-flow connection copy catalogs. */
export type ConnectionCopyTranslator = (key: ConnectionLabelKey) => string | undefined;

/** Default English UI copy for stepped backend connection and Jellyfin auth flows. */
export const DEFAULT_CONNECTION_LABELS: Readonly<Record<ConnectionLabelKey, string>> = Object.freeze({
  [CONNECTION_LABEL_KEY.FLOW_TITLE]: 'Connect Backend',
  [CONNECTION_LABEL_KEY.PROVIDER_JELLYFIN]: 'Jellyfin Local / HTTPS',
  [CONNECTION_LABEL_KEY.PROVIDER_OPENCLIENT_OTT]: 'OpenClient OTT JSON',
  [CONNECTION_LABEL_KEY.PROVIDER_LOCAL_MOCK]: 'Local Mock Sandbox',
  [CONNECTION_LABEL_KEY.LAYER_SELF_HOSTED]: 'Jellyfin (Self-Hosted Media Server)',
  [CONNECTION_LABEL_KEY.LAYER_HTTPS_OTT]: 'HTTPS / OTT Catalog',
  [CONNECTION_LABEL_KEY.LAYER_LOCAL_MOCK]: 'Local Mock Sandbox',
  [CONNECTION_LABEL_KEY.STEP_LAYER_TITLE]: 'Choose Backend DI Abstraction',
  [CONNECTION_LABEL_KEY.STEP_LAYER_SUBTITLE]: 'Select self-hosted, OTT catalog, or local mock sandbox.',
  [CONNECTION_LABEL_KEY.STEP_LAYER_FIELD_LABEL]: 'Backend Layer',
  [CONNECTION_LABEL_KEY.STEP_LAYER_ERROR]: 'Select a valid backend DI layer.',
  [CONNECTION_LABEL_KEY.STEP_PROVIDER_TITLE]: 'Choose Concrete Provider',
  [CONNECTION_LABEL_KEY.STEP_PROVIDER_FIELD_LABEL]: 'Provider',
  [CONNECTION_LABEL_KEY.STEP_PROVIDER_ERROR]: 'Select a valid backend provider.',
  [CONNECTION_LABEL_KEY.STEP_SERVER_TITLE]: 'Server Info & Probe',
  [CONNECTION_LABEL_KEY.STEP_SERVER_CTA]: 'Connect & Probe',
  [CONNECTION_LABEL_KEY.STEP_SERVER_FIELD_LABEL]: 'Server / Catalog URL',
  [CONNECTION_LABEL_KEY.STEP_SERVER_PLACEHOLDER]: 'https://jellyfin.example.com',
  [CONNECTION_LABEL_KEY.STEP_SERVER_ERROR]: 'Enter a server or catalog URL.',
  [CONNECTION_LABEL_KEY.STEP_AUTH_TITLE]: 'Provider Login',
  [CONNECTION_LABEL_KEY.STEP_AUTH_CTA]: 'Sign In',
  [CONNECTION_LABEL_KEY.STEP_AUTH_METHOD_LABEL]: 'Auth Method',
  [CONNECTION_LABEL_KEY.STEP_AUTH_METHOD_PASSWORD]: 'Username & Password',
  [CONNECTION_LABEL_KEY.STEP_AUTH_METHOD_QUICK_CONNECT]: 'Quick Connect',
  [CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_LABEL]: 'Username',
  [CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_PLACEHOLDER]: 'alice',
  [CONNECTION_LABEL_KEY.STEP_AUTH_USERNAME_ERROR]: 'Username is required.',
  [CONNECTION_LABEL_KEY.STEP_AUTH_PASSWORD_LABEL]: 'Password',
  [CONNECTION_LABEL_KEY.STEP_AUTH_PASSWORD_PLACEHOLDER]: 'Optional if Quick Connect',
  [CONNECTION_LABEL_KEY.CTA_CONTINUE]: 'Continue',
  [CONNECTION_LABEL_KEY.JELLYFIN_FLOW_TITLE]: 'Connect to Jellyfin',
  [CONNECTION_LABEL_KEY.JELLYFIN_SERVER_TITLE]: 'Select Jellyfin Server',
  [CONNECTION_LABEL_KEY.JELLYFIN_SERVER_SUBTITLE]: 'Enter your server URL to verify connectivity.',
  [CONNECTION_LABEL_KEY.JELLYFIN_SERVER_LABEL]: 'Server URL',
  [CONNECTION_LABEL_KEY.JELLYFIN_SERVER_ERROR]: 'Enter a Jellyfin server URL.',
  [CONNECTION_LABEL_KEY.JELLYFIN_METHOD_TITLE]: 'Choose Sign-In Method',
  [CONNECTION_LABEL_KEY.JELLYFIN_METHOD_SUBTITLE]: 'Select how you want to authenticate with this server.',
  [CONNECTION_LABEL_KEY.JELLYFIN_METHOD_LABEL]: 'Authentication Method',
  [CONNECTION_LABEL_KEY.JELLYFIN_METHOD_ERROR]: 'Select a valid sign-in method.',
  [CONNECTION_LABEL_KEY.JELLYFIN_AUTH_SUBTITLE]: 'Authenticate to load your libraries.',
  [CONNECTION_LABEL_KEY.JELLYFIN_TARGET_SERVER_LABEL]: 'Target Server',
  [CONNECTION_LABEL_KEY.JELLYFIN_QC_UNCONFIGURED]: 'Quick Connect is not configured for this client.',
});

/** Resolves a connection flow label key via optional translator `t`, falling back to `DEFAULT_CONNECTION_LABELS`. */
export const resolveConnectionCopy = (key: ConnectionLabelKey, t?: ConnectionCopyTranslator): string =>
  t?.(key) ?? DEFAULT_CONNECTION_LABELS[key];
