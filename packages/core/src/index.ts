export type * from './types.ts';
export { createEventBus, type CreateEventBusOptions } from './eventBus.ts';
export { isRecord, pickStrings, safeJsonParse, toRecordArray, toStringRecord } from './guards.ts';
export { mockFactory } from './mockFactory.ts';
export {
  createPluginRegistry,
  type CreatePluginRegistryOptions,
} from './pluginRegistry.ts';
export {
  BUILT_IN_REDUCERS,
  createComputed,
  createDefaultClientState,
  createReactiveStore,
  createSignal,
  type ClientState,
  type CreateReactiveStoreOptions,
  type RuntimeConfigSnapshotLike,
} from './store/index.ts';
export {
  createClientRouter,
  createDeepLinkCoordinator,
  createPageStateSaver,
  type CreateClientRouterOptions,
  type DeepLinkCoordinator,
  type DeepLinkGateKind,
  type DeepLinkGateStatus,
  type PageStateInput,
  type PageStateSaver,
  type PendingDeepLink,
  type SavedPageState,
} from './router/index.ts';
export {
  createI18n,
  type CreateI18nOptions,
  type I18nInstance,
  type TextDirection,
} from './i18n.ts';
export {
  DEFAULT_LOCALES,
  type LocaleCatalog,
  type LocaleDictionary,
} from './locales.ts';
export {
  generateQrMatrix,
  renderQrSvg,
  type RenderQrSvgOptions,
} from './qrSvg.ts';
export {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ClientError,
  ERROR_CATEGORIES,
  ErrorCategories,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
  createBusinessRestrictionError,
  createErrorManager,
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
  type CreateErrorManagerOptions,
  type ErrorManager,
  type NormalizedClientError,
} from './errorManager/index.ts';
export {
  createFeatureFlags,
  type CreateFeatureFlagsOptions,
} from './featureFlags.ts';
export {
  createExperimentEngine,
  fnv1aHash,
  sampleBeta,
  selectBanditArm,
  selectDeterministicArm,
  type BanditAlgorithm,
  type ExperimentArmConfig,
  type ExperimentArmStats,
  type ExperimentAssignment,
  type ExperimentDefinition,
  type ExperimentEngine,
  type ExperimentEngineOptions,
} from './experiments/index.ts';
export {
  createNetworkMonitor,
  type CreateNetworkMonitorOptions,
  type NetworkMonitor,
} from './networkMonitor.ts';
export {
  compareSemver,
  evaluateComplianceGate,
  type ComplianceGateDecision,
  type ComplianceGateKind,
  type ComplianceGateState,
} from './complianceGate.ts';
export {
  createConsentManager,
  type ConsentCategory,
  type ConsentManager,
  type ConsentSnapshot,
  type OneTrustLike,
  type TcfApiLike,
} from './consentManager.ts';
export * from './telemetry/index.ts';
export * from './memory/index.ts';
export {
  BUILT_IN_THEMES,
  computeContrastRatio,
  createPersistedStorage,
  createPwaManager,
  createSeoMetadataManager,
  createThemeManager,
  escapeHtml,
  escapeHtmlAttr,
  generateServiceWorkerSource,
  renderSsrDocument,
  runA11yAudit,
  serializeInitialStateSafe,
  type A11yAuditReport,
  type A11yNodeLike,
  type A11yViolation,
  type BuiltInThemeId,
  type DisplayPreferences,
  type HeadDocumentLike,
  type OfflineShellManifest,
  type PersistedStorage,
  type PwaManager,
  type SeoMetadataInput,
  type SeoMetadataManager,
  type ServiceWorkerConfig,
  type ServiceWorkerContainerLike,
  type ServiceWorkerRegistrationLike,
  type SsrDocumentInput,
  type StorageBackendLike,
  type ThemeManager,
} from './web/index.ts';
export * from './sdui/index.ts';
export * from './security/index.ts';
