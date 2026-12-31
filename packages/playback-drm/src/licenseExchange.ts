import type { EventBus } from '@openwebclient/data-types/runtime';
import { DRM_ERROR_CODES, DRM_KEY_STATUSES, DRM_KEY_SYSTEMS, isDrmKeySystem } from './drmEnums.ts';
import type {
  CodedError,
  DrmFetchLike,
  DrmKeySessionLike,
  DrmNavigatorLike,
} from './types.ts';

export { DRM_ERROR_CODES, DRM_KEY_STATUSES, DRM_KEY_SYSTEMS, isDrmKeySystem };

export type {
  CodedError,
  DrmFetchLike,
  DrmKeySessionLike,
  DrmNavigatorLike,
  MediaKeysLike,
  MediaKeySystemAccessLike,
} from './types.ts';

/** Resolves default browser EME navigator API when available. */
export const resolveDefaultDrmNavigator = (): DrmNavigatorLike | null => {
  if (typeof navigator === 'undefined' || typeof navigator.requestMediaKeySystemAccess !== 'function') return null;
  return navigator;
};

/** Resolves default browser fetch API for binary DRM license challenges. */
export const resolveDefaultDrmFetch = (): DrmFetchLike | null => {
  return typeof fetch !== 'undefined' ? (u, init) => fetch(u, init) : null;
};

/** Extracts a machine-readable error code and message from an unknown exception. */
export const readDrmErrorDetail = (err: unknown, fallbackCode: string): { code: string; message: string } => {
  const rawCode = err && typeof err === 'object' ? Reflect.get(err, 'code') : undefined;
  const code = typeof rawCode === 'string' && rawCode ? rawCode : fallbackCode;
  return { code, message: err instanceof Error ? err.message : String(err) };
};

/** Type guard verifying an ArrayBuffer or ArrayBufferView initData payload. */
export const isDrmBufferSource = (value: unknown): value is BufferSource => {
  return value instanceof ArrayBuffer || ArrayBuffer.isView(value);
};

/** Detects Smart TV cold-boot RTC clock skew (> thresholdMs) from an HTTP `Date` response header. */
export const detectClockSkewMs = (
  serverDateHeader: string | null | undefined,
  localNowMs = Date.now(),
  thresholdMs = 60_000,
): { skewed: boolean; skewMs: number } => {
  if (!serverDateHeader) return { skewed: false, skewMs: 0 };
  const serverMs = Date.parse(serverDateHeader);
  if (!Number.isFinite(serverMs)) return { skewed: false, skewMs: 0 };

  const safeLocalMs = Number.isFinite(localNowMs) ? localNowMs : Date.now();
  const safeThresholdMs = Number.isFinite(thresholdMs) && thresholdMs >= 0 ? thresholdMs : 60_000;
  const skewMs = serverMs - safeLocalMs;
  return { skewed: Math.abs(skewMs) > safeThresholdMs, skewMs };
};

/** Creates an Error carrying a machine-readable `code` without unsafe casts. */
export const createCodedError = (message: string, code: string): CodedError => {
  return Object.assign(new Error(message), { code });
};

export const exchangeDrmLicense = async ({
  session,
  messagePayload,
  licenseUrl,
  licenseHeaders,
  fetchImpl,
  activeKeySystem,
  eventBus,
}: {
  session: DrmKeySessionLike;
  messagePayload: ArrayBuffer | undefined;
  licenseUrl?: string;
  licenseHeaders?: Record<string, string>;
  fetchImpl?: DrmFetchLike | null;
  activeKeySystem: string | null;
  eventBus?: EventBus | null;
}): Promise<void> => {
  if (!licenseUrl || typeof fetchImpl !== 'function') {
    throw new Error('DRM license acquisition requires licenseUrl and fetchImpl.');
  }

  const res = await fetchImpl(licenseUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/octet-stream', ...licenseHeaders },
    ...(messagePayload !== undefined ? { body: messagePayload } : {}),
  });

  const skew = detectClockSkewMs(res.headers?.get?.('date'));
  if (skew.skewed) {
    eventBus?.emit('drm:clock-skew-detected', { keySystem: activeKeySystem, skewMs: skew.skewMs });
  }
  if (!res.ok) throw createCodedError(`DRM license request failed (${res.status})`, `DRM_LICENSE_HTTP_${res.status}`);

  const licenseBuf = await res.arrayBuffer();
  await session.update(licenseBuf);
  eventBus?.emit('drm:license-updated', { keySystem: activeKeySystem });
};

export const emitDrmKeyStatuses = ({
  session,
  activeKeySystem,
  eventBus,
}: {
  session: DrmKeySessionLike;
  activeKeySystem: string | null;
  eventBus?: EventBus | null;
}): void => {
  const statuses: string[] = [];
  if (session.keyStatuses && typeof session.keyStatuses.forEach === 'function') {
    session.keyStatuses.forEach((status) => statuses.push(status));
  }
  if (!eventBus) return;

  if (statuses.includes(DRM_KEY_STATUSES.OUTPUT_RESTRICTED)) {
    eventBus.emit('drm:error', { code: DRM_ERROR_CODES.OUTPUT_RESTRICTED, message: 'HDCP output restriction blocked protected playback.' });
  } else if (statuses.includes(DRM_KEY_STATUSES.EXPIRED)) {
    eventBus.emit('drm:error', { code: DRM_ERROR_CODES.LICENSE_EXPIRED, message: 'DRM license expired; re-acquisition required.' });
  } else if (statuses.includes(DRM_KEY_STATUSES.INTERNAL_ERROR)) {
    eventBus.emit('drm:error', { code: DRM_ERROR_CODES.INTERNAL_ERROR, message: 'CDM reported an internal key session error.' });
  } else {
    eventBus.emit('drm:key-status', { keySystem: activeKeySystem, statuses });
  }
};

/** Races an EME session/keys teardown promise against a bounded timeout so hung TEE handles never deadlock. */
export const raceBoundedTeardown = (promise: Promise<unknown>, timeoutMs: number): Promise<void> => {
  if (timeoutMs <= 0) return promise.then(() => undefined, () => undefined);

  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });

  return Promise.race([promise.then(() => undefined, () => undefined), timeout]).finally(() => {
    if (timer !== null) clearTimeout(timer);
  });
};
