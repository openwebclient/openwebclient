export {
  renderRuntimeConfigScript,
  resolveRuntimeBootConfig,
  type OpenClientRuntimeConfig,
  type ResolvedRuntimeBootConfig,
  type ResolveRuntimeBootConfigInput,
} from './bootConfig.ts';
export {
  DEFAULT_CLIENT_ENV_TO_BACKEND_ENV_MAP,
  DEFAULT_JELLYFIN_ENV_CAPABILITIES,
  DEFAULT_OTT_ENV_CAPABILITIES,
  DEFAULT_ROOT_CONFIG,
  DEFAULT_URL_TO_CLIENT_ENV_MAP,
} from './defaults.ts';
export { buildDefaultDeployments } from './defaultDeployments.ts';
export {
  assertNoEmbeddedSecrets,
  DEFAULT_ENV_ALLOWLIST,
  extractAllowlistedEnvSignals,
  redactSensitiveFields,
} from './envAllowlist.ts';
export { createClientEnvEvaluator, type ClientEnvEvaluator } from './evaluator.ts';
export {
  chooseClientEnvConfig,
  getClientEnvForUrl,
} from './resolver.ts';
export {
  assertValidEnvConfigSchema,
  CLIENT_ENV_CONFIG_JSON_SCHEMA,
  CLIENT_ENV_CONFIG_SCHEMA_VERSION,
  serializeResolvedConfig,
  validateEnvConfigSchema,
} from './schema.ts';
export {
  applyVerifiedRuntimeOverlay,
  signRuntimeConfigOverlay,
  verifyRuntimeConfigOverlay,
  type SignedRuntimeConfigOverlay,
} from './signedOverlay.ts';
export type {
  BackendEnvId,
  CanonicalBackendEnvId,
  CanonicalClientEnvId,
  ChooseClientEnvConfigOptions,
  ClientEnvId,
  ClientEnvToBackendEnvMap,
  ClientRuntimeDefaults,
  JellyfinProviderEnvConfig,
  OpenClientEnvConfig,
  OpenClientRootEnvConfig,
  OttProviderEnvConfig,
  PlatformServicesEnvConfig,
  ResolvedClientEnvConfig,
  RuntimeEnvSignals,
  SpaDeploymentSurfaceConfig,
  SpaSurfaceId,
  UrlToClientEnvEntry,
  UrlToClientEnvMap,
} from './types.ts';
export {
  ClientEnvConfigError,
  validateClientEnvToBackendEnvMap,
  validateUrlToClientEnvMap,
  type ClientEnvConfigErrorCode,
} from './validators.ts';
