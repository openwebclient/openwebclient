import { createEnumGuard, freezeEnumValues } from '@openwebclient/data-types/account';

/** Canonical closed-world Jellyfin authentication methods for stepped login. */
export const JELLYFIN_AUTH_METHOD = /*#__PURE__*/ Object.freeze({
  PASSWORD: 'password',
  QUICK_CONNECT: 'quick-connect',
} as const);

/** Supported Jellyfin authentication methods for stepped login. */
export type JellyfinAuthMethod = (typeof JELLYFIN_AUTH_METHOD)[keyof typeof JELLYFIN_AUTH_METHOD];

/** Ordered canonical Jellyfin authentication methods for runtime guards and validation. */
export const JELLYFIN_AUTH_METHODS: readonly JellyfinAuthMethod[] = freezeEnumValues(JELLYFIN_AUTH_METHOD);

/** Runtime type guard checking whether an unknown value is a canonical `JellyfinAuthMethod`. */
export const isJellyfinAuthMethod = createEnumGuard(JELLYFIN_AUTH_METHODS);

/** Canonical closed-world step IDs for `createJellyfinAuthFlowPlugin`. */
export const JELLYFIN_AUTH_STEP_ID = /*#__PURE__*/ Object.freeze({
  SERVER: 'server',
  METHOD: 'method',
  AUTHENTICATE: 'authenticate',
} as const);

/** Union of canonical Jellyfin auth step IDs. */
export type JellyfinAuthStepId = (typeof JELLYFIN_AUTH_STEP_ID)[keyof typeof JELLYFIN_AUTH_STEP_ID];

/** Ordered canonical Jellyfin auth step IDs for runtime guards and validation. */
export const JELLYFIN_AUTH_STEP_IDS: readonly JellyfinAuthStepId[] = freezeEnumValues(JELLYFIN_AUTH_STEP_ID);

/** Runtime type guard checking whether an unknown value is a canonical `JellyfinAuthStepId`. */
export const isJellyfinAuthStepId = createEnumGuard(JELLYFIN_AUTH_STEP_IDS);

/** Canonical plugin ID for `createJellyfinAuthFlowPlugin`. */
export const JELLYFIN_AUTH_PLUGIN_ID = 'jellyfin-auth' as const;

/** Closed-world backend DI abstraction layers for unified connection setup. */
export const BACKEND_DI_LAYER = /*#__PURE__*/ Object.freeze({
  SELF_HOSTED: 'self-hosted',
  HTTPS_OTT: 'https-ott',
  LOCAL_MOCK: 'local-mock',
} as const);

/** Union of canonical `BackendDiLayer` values. */
export type BackendDiLayer = (typeof BACKEND_DI_LAYER)[keyof typeof BACKEND_DI_LAYER];

/** Ordered canonical backend DI layers for runtime guards and validation. */
export const BACKEND_DI_LAYERS: readonly BackendDiLayer[] = freezeEnumValues(BACKEND_DI_LAYER);

/** Runtime type guard checking whether an unknown value is a canonical `BackendDiLayer`. */
export const isBackendDiLayer = createEnumGuard(BACKEND_DI_LAYERS);

/** Canonical built-in concrete backend provider IDs. */
export const BACKEND_CONNECTION_PROVIDER = /*#__PURE__*/ Object.freeze({
  JELLYFIN: 'jellyfin',
  OPENCLIENT_OTT: 'openclient-ott',
  LOCAL_MOCK: 'local-mock',
} as const);

/** Union of canonical `BackendConnectionProvider` values. */
export type BackendConnectionProvider = (typeof BACKEND_CONNECTION_PROVIDER)[keyof typeof BACKEND_CONNECTION_PROVIDER];

/** Ordered canonical backend connection provider IDs. */
export const BACKEND_CONNECTION_PROVIDERS: readonly BackendConnectionProvider[] = freezeEnumValues(BACKEND_CONNECTION_PROVIDER);

/** Runtime type guard checking whether an unknown value is a canonical `BackendConnectionProvider`. */
export const isBackendConnectionProvider = createEnumGuard(BACKEND_CONNECTION_PROVIDERS);

/** Closed-world step IDs for `createBackendConnectionFlowPlugin`. */
export const BACKEND_CONNECTION_STEP_ID = /*#__PURE__*/ Object.freeze({
  LAYER: 'layer',
  PROVIDER: 'provider',
  SERVER: 'server',
  AUTHENTICATE: 'authenticate',
} as const);

/** Union of canonical `BackendConnectionStepId` values. */
export type BackendConnectionStepId = (typeof BACKEND_CONNECTION_STEP_ID)[keyof typeof BACKEND_CONNECTION_STEP_ID];

/** Ordered canonical backend connection step IDs. */
export const BACKEND_CONNECTION_STEP_IDS: readonly BackendConnectionStepId[] = freezeEnumValues(BACKEND_CONNECTION_STEP_ID);

/** Runtime type guard checking whether an unknown value is a canonical `BackendConnectionStepId`. */
export const isBackendConnectionStepId = createEnumGuard(BACKEND_CONNECTION_STEP_IDS);

/** Canonical plugin ID for `createBackendConnectionFlowPlugin`. */
export const BACKEND_CONNECTION_PLUGIN_ID = 'backend-connection' as const;
