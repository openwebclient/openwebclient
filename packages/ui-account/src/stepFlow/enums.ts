/** Canonical closed-world Jellyfin authentication methods for stepped login. */
export const JELLYFIN_AUTH_METHOD = /*#__PURE__*/ Object.freeze({
  PASSWORD: 'password',
  QUICK_CONNECT: 'quick-connect',
} as const);

/** Supported Jellyfin authentication methods for stepped login. */
export type JellyfinAuthMethod = (typeof JELLYFIN_AUTH_METHOD)[keyof typeof JELLYFIN_AUTH_METHOD];

/** Ordered canonical Jellyfin authentication methods for runtime guards and validation. */
export const JELLYFIN_AUTH_METHODS: readonly JellyfinAuthMethod[] = /*#__PURE__*/ Object.freeze(
  Object.values(JELLYFIN_AUTH_METHOD),
);

const JELLYFIN_AUTH_METHOD_SET: ReadonlySet<string> = new Set<string>(JELLYFIN_AUTH_METHODS);

/** Runtime type guard checking whether an unknown value is a canonical `JellyfinAuthMethod`. */
export const isJellyfinAuthMethod = (value: unknown): value is JellyfinAuthMethod =>
  typeof value === 'string' && JELLYFIN_AUTH_METHOD_SET.has(value);

/** Canonical closed-world step IDs for `createJellyfinAuthFlowPlugin`. */
export const JELLYFIN_AUTH_STEP_ID = /*#__PURE__*/ Object.freeze({
  SERVER: 'server',
  METHOD: 'method',
  AUTHENTICATE: 'authenticate',
} as const);

/** Union of canonical Jellyfin auth step IDs. */
export type JellyfinAuthStepId = (typeof JELLYFIN_AUTH_STEP_ID)[keyof typeof JELLYFIN_AUTH_STEP_ID];

/** Ordered canonical Jellyfin auth step IDs for runtime guards and validation. */
export const JELLYFIN_AUTH_STEP_IDS: readonly JellyfinAuthStepId[] = /*#__PURE__*/ Object.freeze(
  Object.values(JELLYFIN_AUTH_STEP_ID),
);

const JELLYFIN_AUTH_STEP_ID_SET: ReadonlySet<string> = new Set<string>(JELLYFIN_AUTH_STEP_IDS);

/** Runtime type guard checking whether an unknown value is a canonical `JellyfinAuthStepId`. */
export const isJellyfinAuthStepId = (value: unknown): value is JellyfinAuthStepId =>
  typeof value === 'string' && JELLYFIN_AUTH_STEP_ID_SET.has(value);

/** Canonical plugin ID for `createJellyfinAuthFlowPlugin`. */
export const JELLYFIN_AUTH_PLUGIN_ID = 'jellyfin-auth' as const;
