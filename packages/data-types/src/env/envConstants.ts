/** Canonical finite-state backend environment identifiers shared across providers and routing. */
export const CANONICAL_BACKEND_ENVS = /*#__PURE__*/ Object.freeze({
  DEV: 'dev',
  STG: 'stg',
  PREPROD: 'preprod',
  PROD: 'prod',
} as const);

/** Canonical finite-state backend environment tiers supported across OpenClient providers. */
export type CanonicalBackendEnvId = (typeof CANONICAL_BACKEND_ENVS)[keyof typeof CANONICAL_BACKEND_ENVS];
/** Backend environment identifier preserving strict canonical autocomplete plus custom extensions. */
export type BackendEnvId = CanonicalBackendEnvId | (string & {});

/** Canonical finite-state client container environment identifiers resolved from host URLs or overrides. */
export const CANONICAL_CLIENT_ENVS = /*#__PURE__*/ Object.freeze({
  LOCAL: 'local',
  SBX: 'sbx',
  DEV: 'dev',
  STG: 'stg',
  PREPROD: 'preprod',
  PROD: 'prod',
  TV_WEBOS_PROD: 'tv_webos_prod',
  TV_TIZEN_PROD: 'tv_tizen_prod',
  WORKBENCH_PROD: 'workbench_prod',
  PLATFORM_PROD: 'platform_prod',
  PORTFOLIO_PROD: 'portfolio_prod',
} as const);

/** Canonical finite-state client runtime environment identifiers mapped from host URLs or overrides. */
export type CanonicalClientEnvId = (typeof CANONICAL_CLIENT_ENVS)[keyof typeof CANONICAL_CLIENT_ENVS];
/** Client runtime environment identifier supporting built-in states and custom extensions. */
export type ClientEnvId = CanonicalClientEnvId | (string & {});

/** Canonical runtime deployment tier levels accepted by server profiles and env routing. */
export const BACKEND_ENV_LEVELS = /*#__PURE__*/ Object.freeze({
  LOCAL: 'local',
  DEV: 'dev',
  PR: 'pr',
  UAT: 'uat',
  PROD: 'prod',
} as const);

/** Canonical runtime environment levels supported across SPAs and server profile routing. */
export type BackendEnvironmentLevel = (typeof BACKEND_ENV_LEVELS)[keyof typeof BACKEND_ENV_LEVELS];

/** Canonical media backend provider flavor identifiers used across OpenClient contracts and stores. */
export const SERVER_PROVIDER_FLAVORS = /*#__PURE__*/ Object.freeze({
  JELLYFIN: 'jellyfin',
  OTT: 'ott',
  PEERTUBE: 'peertube',
  CUSTOM: 'custom',
} as const);

/** Canonical media backend provider flavor identifier. */
export type ServerProviderFlavor = (typeof SERVER_PROVIDER_FLAVORS)[keyof typeof SERVER_PROVIDER_FLAVORS];

const CANONICAL_BACKEND_ENV_SET: ReadonlySet<string> = new Set(Object.values(CANONICAL_BACKEND_ENVS));
const CANONICAL_CLIENT_ENV_SET: ReadonlySet<string> = new Set(Object.values(CANONICAL_CLIENT_ENVS));
const BACKEND_ENV_LEVEL_SET: ReadonlySet<string> = new Set(Object.values(BACKEND_ENV_LEVELS));
const SERVER_PROVIDER_FLAVOR_SET: ReadonlySet<string> = new Set(Object.values(SERVER_PROVIDER_FLAVORS));

/** Runtime type guard verifying whether a value is a canonical backend environment ID. */
export const isCanonicalBackendEnv = (value: unknown): value is CanonicalBackendEnvId =>
  typeof value === 'string' && CANONICAL_BACKEND_ENV_SET.has(value);

/** Runtime type guard verifying whether a value is a canonical client environment ID. */
export const isCanonicalClientEnv = (value: unknown): value is CanonicalClientEnvId =>
  typeof value === 'string' && CANONICAL_CLIENT_ENV_SET.has(value);

/** Runtime type guard verifying whether a value is a canonical backend environment tier level. */
export const isBackendEnvLevel = (value: unknown): value is BackendEnvironmentLevel =>
  typeof value === 'string' && BACKEND_ENV_LEVEL_SET.has(value);

/** Runtime type guard verifying whether a value is a canonical server provider flavor. */
export const isServerProviderFlavor = (value: unknown): value is ServerProviderFlavor =>
  typeof value === 'string' && SERVER_PROVIDER_FLAVOR_SET.has(value);
