export { isRecord, pickStrings, safeJsonParse, toRecordArray, toStringRecord } from './guards.ts';
export { STORAGE_KEYS, type StorageKey } from './storageKeys.ts';
export { escapeHtml, escapeHtmlAttr } from './html.ts';
export { compareSemver, parseSemverTuple } from './semver.ts';
export { constantTimeHexEqual, fnv1aHash } from './hash.ts';
export { canonicalJsonStringify } from './canonicalJson.ts';
export {
  RETRYABLE_HTTP_STATUSES,
  computeBackoffDelayMs,
  defaultSleep,
  fetchTextWithTimeout,
  parseRetryAfterMs,
  type BackoffOptions,
  type FetchTextOptions,
} from './httpPrimitives.ts';
export {
  findEmbeddedSecretPath,
  isSecretKeyName,
  isSecretStringValue,
  isSensitiveKey,
  redactSensitiveConfigFields,
  redactSensitiveValue,
} from './redactSensitive.ts';
export { mockFactory } from './mockFactory.ts';
export { formatTimecode } from './timecode.ts';
export { generateQrMatrix, renderQrSvg, type RenderQrSvgOptions } from './qrSvg.ts';
export {
  BACKEND_ENV_LEVELS,
  CANONICAL_BACKEND_ENVS,
  CANONICAL_CLIENT_ENVS,
  SERVER_PROVIDER_FLAVORS,
  isBackendEnvLevel,
  isCanonicalBackendEnv,
  isCanonicalClientEnv,
  isServerProviderFlavor,
} from './envConstants.ts';
export {
  createBoundedCache,
  createBoundedPrefetchCache,
  createMemoryPressureManager,
  createViewportReclaimer,
  getDefaultViewportReclaimer,
  resetDefaultViewportReclaimer,
  type BoundedCache,
  type BoundedCacheOptions,
  type BoundedCacheStats,
  type BoundedPrefetchCache,
  type MemoryPressureHandler,
  type MemoryPressureLevel,
  type MemoryPressureManager,
  type MemoryPressureManagerOptions,
  type PrefetchedResource,
  type ViewportObserverLike,
  type ViewportReclaimHandlers,
  type ViewportReclaimer,
  type ViewportReclaimerOptions,
  type ViewportReclaimerStats,
} from './memory/index.ts';
