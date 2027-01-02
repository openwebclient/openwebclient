import { CORE_EVENT_CHANNELS } from '../eventChannels.ts';
import { STORE_ACTIONS } from '../store/storeActions.ts';
import { toUserSafeError } from '@openwebclient/data-types/error';
import { classifyErrorWithRoute } from './classify.ts';
import {
  AppErrorCodes,
  BusinessRestrictionErrorCodes,
  ERROR_CATEGORIES,
  ErrorCategories,
  ErrorCodesService,
  ErrorPrefixes,
  ROUTE_CATEGORIES,
} from './constants.ts';
import {
  ClientError,
  createBusinessRestrictionError,
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
  type ErrorInputLike,
  type NormalizedClientError,
} from './helpers.ts';
import type {
  CreateErrorManagerOptions,
  ErrorManager,
  ErrorTelemetryPort,
  UserSafeError,
} from './types.ts';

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
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
  type CreateErrorManagerOptions,
  type ErrorInputLike,
  type ErrorManager,
  type ErrorTelemetryPort,
  type NormalizedClientError,
  type UserSafeError,
};

/**
 * Five-tier cross-client error normalizer & event emitter (RFC-001 §8.3).
 * Explicitly separates business policy restrictions (`BEX-*`) from technical faults.
 */
export const createErrorManager = ({
  eventBus = null,
  store = null,
  getCurrentRoute = null,
  telemetryPort = null,
}: CreateErrorManagerOptions = {}): ErrorManager => {
  const classify = (
    error: unknown,
    fallbackCategory: string = ERROR_CATEGORIES.UNKNOWN,
  ): NormalizedClientError | null => classifyErrorWithRoute(error, fallbackCategory, getCurrentRoute)?.normalized ?? null;

  const report = (error: unknown, fallbackCategory?: string): NormalizedClientError | null => {
    const classified = classifyErrorWithRoute(error, fallbackCategory, getCurrentRoute);
    if (!classified) return null;

    const { normalized, routePath } = classified;
    if (store) store.dispatch(STORE_ACTIONS.ERROR_SET, normalized);

    if (eventBus) {
      eventBus.emit(
        normalized.isBusinessRestriction
          ? CORE_EVENT_CHANNELS.ERROR_BUSINESS_RESTRICTION
          : CORE_EVENT_CHANNELS.ERROR_REPORTED,
        normalized,
      );
      if (normalized.isBusinessRestriction) eventBus.emit(CORE_EVENT_CHANNELS.ERROR_REPORTED, normalized);
    }

    if (telemetryPort) {
      const safe = toUserSafeError({
        code: normalized.code,
        category: normalized.category,
        ...(normalized.correlationId ? { correlationId: normalized.correlationId } : {}),
        retryable: normalized.retryable,
        timestamp: normalized.timestamp,
      });

      void telemetryPort.emitError({
        correlationId: safe.correlationId,
        errorCode: normalized.code,
        category: normalized.category,
        severity: safe.severity,
        routePath,
        isBusinessRestriction: normalized.isBusinessRestriction,
        recoverable: normalized.recoverable,
        timestamp: normalized.timestamp,
      });
    }

    return normalized;
  };

  const clear = (): void => {
    if (store) store.dispatch(STORE_ACTIONS.ERROR_SET, null);
    if (eventBus) eventBus.emit(CORE_EVENT_CHANNELS.ERROR_CLEARED, {});
  };

  return Object.freeze({ classify, report, clear });
};
