import type { ErrorTelemetryPort, UserSafeError } from '@openwebclient/data-types/error';
import type { EventBus, ReactiveStore } from '../types.ts';
import type { NormalizedClientError } from './helpers.ts';

export type { ErrorTelemetryPort, UserSafeError };

/** Dependency-injection options wiring `createErrorManager` to EventBus, store, router, and telemetry. */
export interface CreateErrorManagerOptions {
  eventBus?: EventBus | null;
  store?: ReactiveStore | null;
  getCurrentRoute?: (() => string) | null;
  telemetryPort?: ErrorTelemetryPort | null;
}

/** Client error classifier and reporter distinguishing technical faults from policy gates. */
export interface ErrorManager {
  classify(error: unknown, fallbackCategory?: string): NormalizedClientError | null;
  report(error: unknown, fallbackCategory?: string): NormalizedClientError | null;
  clear(): void;
}
