export type {
  AccessibilityAnnouncer, ClientRouter, ComputedSignal, EventBus, EventBusHandler, EventBusHistoryEntry, FeatureFlags, PluginDescriptor,
  PluginInstallContext, PluginRegistry, ReactiveStore, RouteDefinition, RouteState, Signal, SignalListener, StoreAction, StoreReducer,
  TelemetryEnvelope, TelemetryPipeline, Unsubscribe
} from './types.ts';
export { createEventBus, type CreateEventBusOptions } from './eventBus.ts';
export { CORE_EVENT_CHANNELS, type CoreEventChannel } from './eventChannels.ts';
export { isRecord, pickStrings, safeJsonParse, toRecordArray, toStringRecord } from './guards.ts';
export { mockFactory } from './mockFactory.ts';
export { createPluginRegistry, type CreatePluginRegistryOptions } from './pluginRegistry.ts';
export {
  BUILT_IN_REDUCERS, STORE_ACTIONS, createComputed, createDefaultClientState, createReactiveStore, createSignal,
  type BuiltInStoreActionType, type ClientState, type CreateReactiveStoreOptions, type RuntimeConfigSnapshotLike
} from './store/index.ts';
export {
  createClientRouter, createDeepLinkCoordinator, createPageStateSaver, type CreateClientRouterOptions, type DeepLinkCoordinator,
  type DeepLinkGateKind, type DeepLinkGateStatus, type PageStateInput, type PageStateSaver, type PendingDeepLink, type SavedPageState
} from './router/index.ts';
export { TEXT_DIRECTION, createI18n, isTextDirection, type CreateI18nOptions, type I18nInstance, type TextDirection } from './i18n.ts';
export { DEFAULT_LOCALES, type LocaleCatalog, type LocaleDictionary } from './locales.ts';
export { generateQrMatrix, renderQrSvg, type RenderQrSvgOptions } from './qrSvg.ts';
export {
  AppErrorCodes, BusinessRestrictionErrorCodes, ClientError, ERROR_CATEGORIES, ErrorCategories, ErrorCodesService, ErrorPrefixes,
  ROUTE_CATEGORIES, createBusinessRestrictionError, createErrorManager, getRouteErrorPrefix, isBusinessRestrictionCode,
  type CreateErrorManagerOptions, type ErrorManager, type NormalizedClientError
} from './errorManager/index.ts';
export { createFeatureFlags, type CreateFeatureFlagsOptions } from './featureFlags.ts';
export {
  createExperimentEngine, fnv1aHash, sampleBeta, selectBanditArm, selectDeterministicArm, type BanditAlgorithm, type ExperimentArmConfig,
  type ExperimentArmStats, type ExperimentAssignment, type ExperimentDefinition, type ExperimentEngine, type ExperimentEngineOptions
} from './experiments/index.ts';
export { createNetworkMonitor, type CreateNetworkMonitorOptions, type NetworkMonitor } from './networkMonitor.ts';
export {
  COMPLIANCE_GATE_KIND, compareSemver, evaluateComplianceGate, type ComplianceGateDecision, type ComplianceGateKind, type ComplianceGateState
} from './complianceGate.ts';
export {
  CONSENT_CATEGORY, createConsentManager, isConsentCategory, type ConsentCategory, type ConsentManager, type ConsentSnapshot,
  type OneTrustLike, type TcfApiLike
} from './consentManager.ts';
export {
  CLIENT_OPS_SIGNAL_KIND, createAccessibilityAnnouncer, createAppAnalyticsPlugin, createLogger, createObservabilitySinks,
  createOpsSignalsClient, createTelemetryPipeline, isClientOpsSignalKind, type AppAnalyticsPluginConfig, type ClientMemoryMetrics,
  type ClientOpsSignal, type ClientOpsSignalKind, type CreateAccessibilityAnnouncerOptions, type CreateOpsSignalsClientOptions,
  type CreateTelemetryPipelineOptions, type DatadogRumLike, type LogEntry, type LogLevel, type LogSink, type MuxDataLike,
  type ObservabilitySinks, type OpsSignalsClient, type OpsSignalsClientSnapshot, type SegmentLike, type SentryLike,
  type StructuredLogger, type TelemetryDeviceContextLike
} from './telemetry/index.ts';
export {
  createBoundedCache, createBoundedPrefetchCache, createMemoryPressureManager, createViewportReclaimer, getDefaultViewportReclaimer,
  resetDefaultViewportReclaimer, type BoundedCache, type BoundedCacheOptions, type BoundedCacheStats, type BoundedPrefetchCache,
  type MemoryPressureHandler, type MemoryPressureLevel, type MemoryPressureManager, type MemoryPressureManagerOptions,
  type PrefetchedResource, type ViewportObserverLike, type ViewportReclaimHandlers, type ViewportReclaimer, type ViewportReclaimerOptions,
  type ViewportReclaimerStats
} from './memory/index.ts';
export {
  A11Y_VIOLATION_SEVERITY, BUILT_IN_THEMES, computeContrastRatio, createPersistedStorage, createPwaManager, createSeoMetadataManager,
  createThemeManager, escapeHtml, escapeHtmlAttr, generateServiceWorkerSource, isA11yViolationSeverity, renderSsrDocument, runA11yAudit,
  serializeInitialStateSafe, type A11yAuditReport, type A11yNodeLike, type A11yViolation, type A11yViolationSeverity,
  type BuiltInThemeId, type DisplayPreferences, type HeadDocumentLike, type OfflineShellManifest, type PersistedStorage,
  type PwaManager, type SeoMetadataInput, type SeoMetadataManager, type ServiceWorkerConfig, type ServiceWorkerContainerLike,
  type ServiceWorkerRegistrationLike, type SsrDocumentInput, type StorageBackendLike, type ThemeManager
} from './web/index.ts';
export {
  SUPPORTED_SDUI_SCHEMA_VERSION, createSduiLayoutClient, resolveSduiSections, sanitizeSduiProps, validateSduiDocument, type SduiAction,
  type SduiCapabilityContext, type SduiClientOptions, type SduiDiagnosticReason, type SduiFetchImpl, type SduiFetchResponseLike,
  type SduiFetchResult, type SduiFetchSource, type SduiLayoutClient, type SduiPageDocument, type SduiResolutionDiagnostic,
  type SduiResolveOptions, type SduiResolveResult, type SduiResolvedSection, type SduiSectionNode, type SduiSectionVariant,
  type SduiValidationResult, type SduiVisibilityRule
} from './sdui/index.ts';
export {
  canonicalJsonStringify, computeHmacSha256Hex, constantTimeHexEqual, findEmbeddedSecretPath, isSecretKeyName, isSecretStringValue,
  isSensitiveKey, redactSensitiveConfigFields, redactSensitiveValue
} from './security/index.ts';
