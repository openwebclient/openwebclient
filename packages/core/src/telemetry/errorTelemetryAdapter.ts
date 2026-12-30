import type { ErrorTelemetryEvent, ErrorTelemetryPort } from '@openwebclient/data-types/error';
import type { ObservabilitySinks } from './observabilitySinks.ts';
import type { OpsSignalsClient } from './opsSignals/types.ts';

/** Options for `createErrorTelemetryAdapter`. */
export interface CreateErrorTelemetryAdapterOptions {
  readonly opsSignals?: OpsSignalsClient | null;
  readonly observabilitySinks?: ObservabilitySinks | null;
}

/** Scrubs URLs, bearer/JWT tokens, query secrets, and emails from telemetry strings. */
export const scrubTelemetryText = (value: string): string =>
  value
    .replace(/(?:https?|wss?):\/\/[^\s"'<>]+/gi, '[REDACTED_URL]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)?\b/g, '[REDACTED_JWT]')
    .replace(/([?&](?:api_key|token|access_token|secret|password|key)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]')
    .slice(0, 160);

const scrubTelemetryAttrs = (
  attrs?: Readonly<Record<string, string | number | boolean>>,
): Record<string, string | number | boolean> => {
  if (!attrs) return {};
  const cleaned: Record<string, string | number | boolean> = {};

  for (const [key, val] of Object.entries(attrs)) {
    if (/token|secret|password|cookie|key/i.test(key)) {
      cleaned[key] = '[REDACTED]';
    } else if (typeof val === 'string') {
      cleaned[key] = scrubTelemetryText(val);
    } else {
      cleaned[key] = val;
    }
  }

  return cleaned;
};

/**
 * Adapts Layer 0 `ErrorTelemetryPort` onto `OpsSignalsClient` and `ObservabilitySinks`
 * with 1:1 `correlationId` + `ERR-*` parity and strict PII/URL/token scrubbing.
 */
export const createErrorTelemetryAdapter = ({
  opsSignals = null,
  observabilitySinks = null,
}: CreateErrorTelemetryAdapterOptions = {}): ErrorTelemetryPort => ({
  emitError(event: ErrorTelemetryEvent): void {
    const safeRoute = scrubTelemetryText(event.routePath || '/');
    const safeAttrs = {
      ...scrubTelemetryAttrs(event.attrs),
      errorCode: event.errorCode,
      correlationId: event.correlationId,
      category: event.category,
      severity: event.severity,
      isBusinessRestriction: event.isBusinessRestriction,
      recoverable: event.recoverable,
    };

    opsSignals?.record('runtime_error', event.errorCode, {
      route: safeRoute,
      attrs: safeAttrs,
    });

    observabilitySinks?.captureError(new Error(event.errorCode), {
      ...safeAttrs,
      routePath: safeRoute,
      timestamp: event.timestamp,
    });
  },
});
