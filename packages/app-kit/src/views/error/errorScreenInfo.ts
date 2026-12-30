import type { ErrorRecoveryAction, ErrorSeverity } from '@openwebclient/data-types/error';
import type { ErrorScreenInfo } from '@openwebclient/ui-chrome';

type ErrorScreenActionItem = NonNullable<ErrorScreenInfo['actions']>[number];

/** Normalized error-screen payload for `<sbc-error-screen>`. */
export interface SharedErrorScreenInfo extends ErrorScreenInfo {
  readonly code: string;
  readonly category: 'network' | 'auth' | 'drm' | 'media' | 'storage' | 'unknown';
  readonly title: string;
  readonly severity: ErrorSeverity;
  readonly message: string;
  readonly retryable: boolean;
}

const ERR_CATS: Readonly<Record<string, SharedErrorScreenInfo['category']>> = {
  network: 'network',
  auth: 'auth',
  drm: 'drm',
  media: 'media',
  storage: 'storage',
};

const ACTION_LABELS: Readonly<Record<ErrorRecoveryAction, string>> = {
  reconnect: 'Reconnect Server',
  reauth: 'Sign In Again',
  retry: 'Retry',
  home: 'Return Home',
  'copy-code': 'Copy Diagnostic Code',
  dismiss: 'Dismiss',
};

const toRecoveryAction = (val: unknown): ErrorRecoveryAction | null => {
  switch (val) {
    case 'reconnect':
    case 'reauth':
    case 'retry':
    case 'home':
    case 'copy-code':
    case 'dismiss':
      return val;
    default:
      return null;
  }
};

const isRecordValue = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toScreenActions = (rawActions: unknown): ReadonlyArray<ErrorScreenActionItem> | undefined => {
  if (!Array.isArray(rawActions)) return undefined;
  const list: ErrorScreenActionItem[] = [];

  rawActions.forEach((item, index) => {
    const directAction = toRecoveryAction(item);
    if (directAction) {
      list.push({ action: directAction, label: ACTION_LABELS[directAction], ...(index === 0 ? { primary: true } : {}) });
      return;
    }

    const nestedAction = isRecordValue(item) ? toRecoveryAction(item['action']) : null;
    if (nestedAction && isRecordValue(item)) {
      const label = typeof item['label'] === 'string' ? item['label'] : ACTION_LABELS[nestedAction];
      const primary = typeof item['primary'] === 'boolean' ? item['primary'] : index === 0;
      list.push({ action: nestedAction, label, ...(primary ? { primary } : {}) });
    }
  });

  return list.length > 0 ? list : undefined;
};

/** Maps a stored `activeError` / `UserSafeError` record or fallback path into `<sbc-error-screen>` info. */
export const toErrorScreenInfo = (raw: unknown, fallbackPath: string): SharedErrorScreenInfo => {
  if (isRecordValue(raw) && typeof raw['message'] === 'string') {
    const cat = typeof raw['category'] === 'string' ? raw['category'] : '';
    const sev = raw['severity'];
    const severity: ErrorSeverity = sev === 'info' || sev === 'warn' || sev === 'error' || sev === 'fatal' ? sev : 'error';
    const actions = toScreenActions(raw['actions']);
    const correlationId = typeof raw['correlationId'] === 'string' ? raw['correlationId'] : undefined;

    return {
      code: typeof raw['code'] === 'string' ? raw['code'] : 'ERR-SRV-500',
      category: ERR_CATS[cat] ?? 'unknown',
      title: typeof raw['title'] === 'string' ? raw['title'] : 'Something Went Wrong',
      severity,
      message: raw['message'],
      retryable: typeof raw['retryable'] === 'boolean' ? raw['retryable'] : false,
      ...(correlationId !== undefined ? { correlationId } : {}),
      ...(actions !== undefined ? { actions } : {}),
    };
  }
  return {
    code: 'ERR-ROUTE-404',
    category: 'unknown',
    title: 'Page Not Found',
    severity: 'warn',
    message: `Route not found: ${fallbackPath}`,
    retryable: false,
    actions: [{ action: 'home', label: ACTION_LABELS.home, primary: true }],
  };
};
