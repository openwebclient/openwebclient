import { toUserSafeError, type ErrorTaxonomyCode } from '@openwebclient/data-types/error';
import { toErrorScreenInfo } from '@openwebclient/app-kit/views';
import type { ErrorScreenInfo } from '@openwebclient/ui-chrome';
import { SBC_TAGS } from '@openwebclient/ui-tokens/tags';

/** Options for rendering a Workbench player deep-link error screen. */
export interface DeepLinkErrorOptions {
  readonly host: HTMLElement;
  readonly path: string;
  readonly code: ErrorTaxonomyCode;
  readonly correlationId?: string;
}

interface ErrorShape {
  readonly status?: unknown;
  readonly code?: unknown;
}

const isErrorShape = (val: unknown): val is ErrorShape =>
  typeof val === 'object' && val !== null;

/**
 * Classifies a failed deep-link playback error into `ERR-NET-001`, `ERR-AUTH-001`,
 * or `ERR-ROUTE-404` without leaking raw URLs or stack traces.
 */
export const classifyDeepLinkErrorCode = (error: unknown): 'ERR-NET-001' | 'ERR-AUTH-001' | 'ERR-ROUTE-404' => {
  if (isErrorShape(error)) {
    if (error.status === 401 || error.status === 403) return 'ERR-AUTH-001';
    if (typeof error.code === 'string') {
      if (error.code.startsWith('ERR-AUTH') || error.code.includes('AUTH')) return 'ERR-AUTH-001';
      if (error.code.startsWith('ERR-NET') || error.code.includes('NETWORK') || error.code.includes('ABORT')) {
        return 'ERR-NET-001';
      }
    }
  }
  return 'ERR-NET-001';
};

/**
 * Builds `<sbc-error-screen>` info and mounts/updates `<sbc-error-screen>` inside `host`
 * when a `/player/:id` deep link cannot be resolved or fails reachability/auth.
 */
export const renderPlayerDeepLinkError = (options: DeepLinkErrorOptions): ErrorScreenInfo => {
  const safeError = toUserSafeError({
    code: options.code,
    ...(options.correlationId ? { correlationId: options.correlationId } : {}),
  });
  const screenInfo = toErrorScreenInfo(safeError, options.path);
  const existing = options.host.querySelector?.(SBC_TAGS.ERROR_SCREEN) ?? null;

  const el = existing ?? (typeof document !== 'undefined' ? document.createElement(SBC_TAGS.ERROR_SCREEN) : null);
  if (el) {
    Object.assign(el, { errorInfo: screenInfo });
    if (!existing && typeof options.host.appendChild === 'function') {
      options.host.appendChild(el);
    }
  }

  return screenInfo;
};
