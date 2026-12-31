import { PLAYBACK_EVENT_PREFIX, PLAYER_EVENT_PREFIX } from '@openwebclient/data-types/player';
import type { ConsentManager } from '../consentManager.ts';
import type { TelemetryEnvelope } from '../types.ts';

/** Structural subset of the Sentry browser SDK used for exception and breadcrumb forwarding. */
export interface SentryLike {
  captureException(err: unknown, context?: Record<string, unknown>): void;
  addBreadcrumb?(crumb: { category: string; message: string; data?: Record<string, unknown> }): void;
}

/** Structural subset of Datadog RUM used for user action and error forwarding. */
export interface DatadogRumLike {
  addAction(name: string, context?: Record<string, unknown>): void;
  addError(error: unknown, context?: Record<string, unknown>): void;
}

/** Structural subset of Mux Data / QoE emitter receiving playback telemetry events. */
export interface MuxDataLike {
  emit(eventName: string, data?: Record<string, unknown>): void;
}

/** Structural subset of Segment analytics SDK for event tracking and user identification. */
export interface SegmentLike {
  track(eventName: string, properties?: Record<string, unknown>): void;
  identify?(userId: string, traits?: Record<string, unknown>): void;
}

/** Consent-gated multi-vendor observability dispatcher returned by `createObservabilitySinks`. */
export interface ObservabilitySinks {
  readonly telemetrySink: (event: TelemetryEnvelope) => void;
  captureError(error: unknown, context?: Record<string, unknown>): void;
  identifyUser(userId: string, traits?: Record<string, unknown>): void;
}

/**
 * Consent-gated, dependency-injected observability adapters for Sentry,
 * Datadog RUM, Mux Data, and Segment/Conviva without bundling vendor SDKs.
 */
export const createObservabilitySinks = (options: {
  consentManager?: ConsentManager | null;
  sentry?: SentryLike | null;
  datadogRum?: DatadogRumLike | null;
  muxData?: MuxDataLike | null;
  segment?: SegmentLike | null;
} = {}): ObservabilitySinks => {
  const {
    consentManager = null,
    sentry = null,
    datadogRum = null,
    muxData = null,
    segment = null,
  } = options;

  const canEmitAnalytics = (): boolean => {
    return consentManager ? consentManager.canTrack('analytics') : true;
  };

  const telemetrySink = (event: TelemetryEnvelope): void => {
    if (!canEmitAnalytics()) return;

    const payload = { ...event.properties, ts: event.timestamp };
    datadogRum?.addAction(event.eventName, payload);
    segment?.track(event.eventName, payload);

    if (event.eventName.startsWith(PLAYBACK_EVENT_PREFIX) || event.eventName.startsWith(PLAYER_EVENT_PREFIX)) {
      muxData?.emit(event.eventName, payload);
    }
    sentry?.addBreadcrumb?.({
      category: 'telemetry',
      message: event.eventName,
      data: payload,
    });
  };

  const captureError = (error: unknown, context: Record<string, unknown> = {}): void => {
    sentry?.captureException(error, context);
    if (canEmitAnalytics()) {
      datadogRum?.addError(error, context);
    }
  };

  const identifyUser = (userId: string, traits: Record<string, unknown> = {}): void => {
    if (!canEmitAnalytics() || !userId.trim()) return;
    segment?.identify?.(userId, traits);
  };

  return Object.freeze({
    telemetrySink,
    captureError,
    identifyUser,
  });
};
