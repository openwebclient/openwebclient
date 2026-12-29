import type { EventBus, ReactiveStore } from '../types.ts';
import type { NormalizedClientError } from './helpers.ts';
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
} from './helpers.ts';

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
  type ErrorInputLike,
  type NormalizedClientError,
};

/** Dependency-injection options wiring `createErrorManager` to EventBus, store, and router. */
export interface CreateErrorManagerOptions {
  eventBus?: EventBus | null;
  store?: ReactiveStore | null;
  getCurrentRoute?: (() => string) | null;
}

/** Client error classifier and reporter distinguishing technical faults from policy gates. */
export interface ErrorManager {
  classify(error: unknown, fallbackCategory?: string): NormalizedClientError | null;
  report(error: unknown, fallbackCategory?: string): NormalizedClientError | null;
  clear(): void;
}

const errStr = (obj: object | null, k: string): string => {
  const v = obj ? Reflect.get(obj, k) : undefined;
  return typeof v === 'string' ? v : '';
};

const resolveCategory = (code: string, message: string, rawCategory: string, isBiz: boolean): string => {
  if (rawCategory !== ERROR_CATEGORIES.UNKNOWN) return rawCategory;

  if (isBiz) {
    return code === BusinessRestrictionErrorCodes.MATURE_CONTENT
      ? ERROR_CATEGORIES.MATURITY
      : code === BusinessRestrictionErrorCodes.STREAM_LIMIT_REACHED
        ? ERROR_CATEGORIES.CONCURRENCY
        : ERROR_CATEGORIES.AUTH;
  }

  if (/401|403|token|session|auth/i.test(`${code} ${message}`)) return ERROR_CATEGORIES.AUTH;
  if (/drm|widevine|playready|eme|license/i.test(`${code} ${message}`)) return ERROR_CATEGORIES.DRM;
  if (/concurrent|stream.?limit/i.test(`${code} ${message}`)) return ERROR_CATEGORIES.CONCURRENCY;
  if (/network|fetch|offline|timeout/i.test(`${code} ${message}`)) return ERROR_CATEGORIES.NETWORK;
  if (/mse|decode|media|playback|buffer/i.test(`${code} ${message}`)) return ERROR_CATEGORIES.PLAYBACK;
  return rawCategory;
};

/**
 * Five-tier cross-client error normalizer & event emitter (RFC-001 §8.3).
 * Explicitly separates business policy restrictions (`BEX-*`) from technical faults.
 */
export const createErrorManager = ({
  eventBus = null,
  store = null,
  getCurrentRoute = null,
}: CreateErrorManagerOptions = {}): ErrorManager => {
  const classify = (
    error: unknown,
    fallbackCategory: string = ERROR_CATEGORIES.UNKNOWN,
  ): NormalizedClientError | null => {
    if (!error) return null;

    const obj = typeof error === 'object' ? error : null;
    const rawCode = obj ? Reflect.get(obj, 'code') : undefined;
    const code = error instanceof ClientError ? error.code : typeof rawCode === 'string' && rawCode ? rawCode : 'ERR_UNKNOWN';
    const message = errStr(obj, 'message') || String(error);
    const isBusinessRestriction =
      Boolean(obj && Reflect.get(obj, 'isBusinessRestriction')) || isBusinessRestrictionCode(code);

    const category = resolveCategory(code, message, errStr(obj, 'category') || fallbackCategory, isBusinessRestriction);
    const activeRoute = errStr(obj, 'routePath') || (typeof getCurrentRoute === 'function' ? getCurrentRoute() : '');
    const routePrefix = errStr(obj, 'routePrefix') || getRouteErrorPrefix(activeRoute);
    const serviceCode = errStr(obj, 'serviceCode') || ErrorCodesService.GENERIC_ERROR;
    const rawAppCode = obj ? Reflect.get(obj, 'appErrorCode') : undefined;
    const appErrorCode = typeof rawAppCode === 'number' ? rawAppCode : null;

    return Object.freeze({
      code,
      category,
      serviceCode,
      appErrorCode,
      routePrefix,
      supportCode: `${routePrefix}-${serviceCode}-${appErrorCode ?? code}`,
      isBusinessRestriction,
      shouldAlertTechnicalOps: !isBusinessRestriction,
      message,
      recoverable: (obj ? Reflect.get(obj, 'recoverable') : undefined) !== false && category !== ERROR_CATEGORIES.AUTH,
      retryable:
        !isBusinessRestriction &&
        (category === ERROR_CATEGORIES.NETWORK || category === ERROR_CATEGORIES.PLAYBACK),
      timestamp: Date.now(),
    });
  };

  const report = (error: unknown, fallbackCategory?: string): NormalizedClientError | null => {
    const normalized = classify(error, fallbackCategory);
    if (!normalized) return null;

    if (store) store.dispatch('ERROR/SET', normalized);
    if (eventBus) {
      eventBus.emit(
        normalized.isBusinessRestriction ? 'error:business-restriction' : 'error:reported',
        normalized,
      );
      if (normalized.isBusinessRestriction) eventBus.emit('error:reported', normalized);
    }
    return normalized;
  };

  const clear = (): void => {
    if (store) store.dispatch('ERROR/SET', null);
    if (eventBus) eventBus.emit('error:cleared', {});
  };

  return Object.freeze({ classify, report, clear });
};
