export {
  createAccessibilityAnnouncer,
  createTelemetryPipeline,
  type CreateAccessibilityAnnouncerOptions,
  type CreateTelemetryPipelineOptions,
  type TelemetryDeviceContextLike,
} from './analytics.ts';
export {
  createAppAnalyticsPlugin,
  type AppAnalyticsPluginConfig,
} from './createAppAnalyticsPlugin.ts';
export {
  createErrorTelemetryAdapter,
  scrubTelemetryText,
  type CreateErrorTelemetryAdapterOptions,
} from './errorTelemetryAdapter.ts';
export {
  createLogger,
  type LogEntry,
  type LogLevel,
  type LogSink,
  type StructuredLogger,
} from './logger.ts';
export {
  createObservabilitySinks,
  type DatadogRumLike,
  type MuxDataLike,
  type ObservabilitySinks,
  type SegmentLike,
  type SentryLike,
} from './observabilitySinks.ts';
export {
  CLIENT_OPS_SIGNAL_KIND,
  createOpsSignalsClient,
  isClientOpsSignalKind,
  type ClientMemoryMetrics,
  type ClientOpsSignal,
  type ClientOpsSignalKind,
  type CreateOpsSignalsClientOptions,
  type OpsSignalsClient,
  type OpsSignalsClientSnapshot,
} from './opsSignals/index.ts';
