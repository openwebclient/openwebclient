import { ERROR_REGISTRY, type ErrorRecoveryAction, type OpenClientErrorCode } from '@openwebclient/data-types/error';
import { CHROME_LABEL_KEY, resolveChromeCopy } from './chromeCopy.ts';
import type { ErrorScreenActionConfig, ErrorScreenInfo } from './types.ts';

/** Exhaustive recovery copy and CTA actions for a canonical `OpenClientErrorCode`. */
export interface ErrorRecoveryProfile {
  readonly category: string;
  readonly title: string;
  readonly message: string;
  readonly retryable: boolean;
  readonly actions: ReadonlyArray<ErrorScreenActionConfig>;
}

const ACTION_LABELS: Readonly<Record<ErrorRecoveryAction, string>> = Object.freeze({
  reconnect: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_RECONNECT),
  reauth: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_REAUTH),
  retry: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_RETRY),
  home: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_HOME),
  'copy-code': resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_COPY_CODE),
  dismiss: resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_DISMISS),
});

const toActionConfigs = (actions: ReadonlyArray<ErrorRecoveryAction>): ReadonlyArray<ErrorScreenActionConfig> =>
  Object.freeze(actions.map((action, idx) => Object.freeze({ action, label: ACTION_LABELS[action], ...(idx === 0 ? { primary: true } : {}) })));

const profileFor = (code: OpenClientErrorCode): ErrorRecoveryProfile => {
  const entry = ERROR_REGISTRY[code];
  return Object.freeze({
    category: entry.category,
    title: entry.title,
    message: entry.userMessage,
    retryable: entry.retryable,
    actions: toActionConfigs(entry.defaultActions),
  });
};

/** Compile-time-exhaustive recovery copy & CTA map covering every `OpenClientErrorCode`. */
export const ERROR_RECOVERY_PROFILES: Readonly<Record<OpenClientErrorCode, ErrorRecoveryProfile>> = Object.freeze({
  'ERR-NET-001': profileFor('ERR-NET-001'),
  'ERR-NET-002': profileFor('ERR-NET-002'),
  'ERR-NET-003': profileFor('ERR-NET-003'),
  'ERR-AUTH-001': profileFor('ERR-AUTH-001'),
  'ERR-AUTH-002': profileFor('ERR-AUTH-002'),
  'ERR-AUTH-003': profileFor('ERR-AUTH-003'),
  'ERR-DRM-001': profileFor('ERR-DRM-001'),
  'ERR-DRM-002': profileFor('ERR-DRM-002'),
  'ERR-DRM-003': profileFor('ERR-DRM-003'),
  'ERR-PLAY-001': profileFor('ERR-PLAY-001'),
  'ERR-PLAY-002': profileFor('ERR-PLAY-002'),
  'ERR-PLAY-003': profileFor('ERR-PLAY-003'),
  'ERR-SUB-001': profileFor('ERR-SUB-001'),
  'ERR-SUB-002': profileFor('ERR-SUB-002'),
  'ERR-ROUTE-404': profileFor('ERR-ROUTE-404'),
  'ERR-ROUTE-400': profileFor('ERR-ROUTE-400'),
  'ERR-SRV-500': profileFor('ERR-SRV-500'),
  'ERR-SRV-503': profileFor('ERR-SRV-503'),
  'BEX-MATURED-CONTENT': profileFor('BEX-MATURED-CONTENT'),
  'BEX-PREMIUM-REQUIRED': profileFor('BEX-PREMIUM-REQUIRED'),
  'BEX-PREMIUM-DUB-REQUIRED': profileFor('BEX-PREMIUM-DUB-REQUIRED'),
  'BEX-GEO-LOCATION': profileFor('BEX-GEO-LOCATION'),
  'BEX-COMING-SOON-CONTENT': profileFor('BEX-COMING-SOON-CONTENT'),
  'BEX-UNAVAILABLE-CONTENT': profileFor('BEX-UNAVAILABLE-CONTENT'),
  'BEX-STREAM-LIMIT-REACHED': profileFor('BEX-STREAM-LIMIT-REACHED'),
  'BEX-OFFLINE-UNAVAILABLE': profileFor('BEX-OFFLINE-UNAVAILABLE'),
});

const PROFILE_BY_CODE = new Map<string, ErrorRecoveryProfile>(Object.entries(ERROR_RECOVERY_PROFILES));

/** Resolves a canonical `ErrorRecoveryProfile` for `err.code` when known. */
export const lookupErrorRecoveryProfile = (code: string | undefined): ErrorRecoveryProfile | null =>
  typeof code === 'string' ? (PROFILE_BY_CODE.get(code) ?? null) : null;

/** Normalizes `ErrorScreenInfo` with exhaustive `ERROR_RECOVERY_PROFILES` defaults. */
export const normalizeErrorScreenInfo = (err: ErrorScreenInfo | null): ErrorScreenInfo => {
  const profile = lookupErrorRecoveryProfile(err?.code);
  if (!err) {
    const fallback = ERROR_RECOVERY_PROFILES['ERR-SRV-500'];
    return { code: 'ERR-SRV-500', ...fallback };
  }

  if (!profile) return err;

  return {
    ...err,
    category: err.category ?? profile.category,
    title: err.title ?? profile.title,
    message: err.message ?? profile.message,
    retryable: err.retryable ?? profile.retryable,
    actions: err.actions && err.actions.length > 0 ? err.actions : profile.actions,
  };
};
