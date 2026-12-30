import { isRecord } from '../guards.ts';
import {
  BusinessRestrictionErrorCodes,
  ERROR_CATEGORIES,
  ErrorCodesService,
} from './constants.ts';
import {
  ClientError,
  getRouteErrorPrefix,
  isBusinessRestrictionCode,
  type NormalizedClientError,
} from './helpers.ts';

const errStr = (obj: Record<string, unknown> | null, key: string): string => {
  const val = obj?.[key];
  return typeof val === 'string' ? val : '';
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

const createCorrelationId = (timestamp: number): string =>
  `err-${timestamp.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Classifies an arbitrary thrown value into a frozen `NormalizedClientError` and active route path. */
export const classifyErrorWithRoute = (
  error: unknown,
  fallbackCategory: string = ERROR_CATEGORIES.UNKNOWN,
  getCurrentRoute?: (() => string) | null,
): { normalized: NormalizedClientError; routePath: string } | null => {
  if (!error) return null;

  const obj = isRecord(error) ? error : null;
  const rawCode = obj?.['code'];
  const code = error instanceof ClientError
    ? error.code
    : typeof rawCode === 'string' && rawCode
      ? rawCode
      : 'ERR_UNKNOWN';

  const message = error instanceof Error ? error.message || String(error) : errStr(obj, 'message') || String(error);
  const isBusinessRestriction = Boolean(obj?.['isBusinessRestriction']) || isBusinessRestrictionCode(code);
  const category = resolveCategory(code, message, errStr(obj, 'category') || fallbackCategory, isBusinessRestriction);

  const activeRoute = errStr(obj, 'routePath') || (typeof getCurrentRoute === 'function' ? getCurrentRoute() : '');
  const routePrefix = errStr(obj, 'routePrefix') || getRouteErrorPrefix(activeRoute);
  const serviceCode = errStr(obj, 'serviceCode') || ErrorCodesService.GENERIC_ERROR;
  const rawAppCode = obj?.['appErrorCode'];
  const appErrorCode = typeof rawAppCode === 'number' ? rawAppCode : null;

  const timestamp = Date.now();
  const correlationId = errStr(obj, 'correlationId') || createCorrelationId(timestamp);

  const normalized: NormalizedClientError = Object.freeze({
    code,
    category,
    serviceCode,
    appErrorCode,
    routePrefix,
    supportCode: `${routePrefix}-${serviceCode}-${appErrorCode ?? code}`,
    correlationId,
    isBusinessRestriction,
    shouldAlertTechnicalOps: !isBusinessRestriction,
    message,
    recoverable: obj?.['recoverable'] !== false && category !== ERROR_CATEGORIES.AUTH,
    retryable:
      !isBusinessRestriction &&
      (category === ERROR_CATEGORIES.NETWORK || category === ERROR_CATEGORIES.PLAYBACK),
    timestamp,
  });

  return { normalized, routePath: activeRoute };
};
