/** Canonical finite-state backend environment identifiers shared across providers and routing. */
export const CANONICAL_BACKEND_ENVS = /*#__PURE__*/ Object.freeze({
  DEV: 'dev',
  STG: 'stg',
  PREPROD: 'preprod',
  PROD: 'prod',
} as const);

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

/** Canonical runtime deployment tier levels accepted by server profiles and env routing. */
export const BACKEND_ENV_LEVELS = /*#__PURE__*/ Object.freeze({
  LOCAL: 'local',
  DEV: 'dev',
  PR: 'pr',
  UAT: 'uat',
  PROD: 'prod',
} as const);

/** Canonical media backend provider flavor identifiers used across OpenClient contracts and stores. */
export const SERVER_PROVIDER_FLAVORS = /*#__PURE__*/ Object.freeze({
  JELLYFIN: 'jellyfin',
  OTT: 'ott',
  PEERTUBE: 'peertube',
  CUSTOM: 'custom',
} as const);
