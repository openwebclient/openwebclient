import { HDCP_VERSIONS, isHdcpVersion, type HdcpVersion } from './drmEnums.ts';
import { resolveHdcpResolutionCap, type HdcpResolutionCap } from './hdcpResolutionCap.ts';
import {
  createOfflineLicenseManager,
  type OfflineLicenseManager,
  type OfflineLicenseRecord,
} from './offlineLicenseManager.ts';

export {
  HDCP_VERSIONS,
  createOfflineLicenseManager,
  isHdcpVersion,
  resolveHdcpResolutionCap,
  type HdcpResolutionCap,
  type HdcpVersion,
  type OfflineLicenseManager,
  type OfflineLicenseRecord,
};

/** Extracts and normalizes a FairPlay ContentId from an `skd://` URI. */
export const extractFairPlayContentId = (skdUri: string): string =>
  typeof skdUri === 'string' ? skdUri.trim().replace(/^skd:\/\//i, '').trim() : '';

/** Binary fetch interface for FairPlay application certificate and CKC license requests. */
export interface FairPlayFetchLike {
  (url: string, init?: { method?: string; headers?: Record<string, string>; body?: Uint8Array | string }): Promise<{
    ok: boolean;
    status: number;
    arrayBuffer(): Promise<ArrayBuffer>;
  }>;
}

/** Safari FairPlay Streaming (FPS) controller for certificate, SPC/CKC, and HDCP caps. */
export interface FairPlayController {
  fetchAppCertificate(options?: { forceRefresh?: boolean }): Promise<Uint8Array>;
  clearCertificateCache(): void;
  exchangeSpcForCkc(spcPayload: Uint8Array, contentId: string): Promise<Uint8Array>;
  resolveHdcpCap(hdcp: HdcpVersion): HdcpResolutionCap;
}

const DEFAULT_FAIRPLAY_CERT_TTL_MS = 6 * 60 * 60 * 1000;

const defaultFairPlayFetch = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: Uint8Array | string },
) => {
  const reqBody =
    init?.body instanceof Uint8Array
      ? new Blob([new Uint8Array(init.body)])
      : init?.body;
  return fetch(url, {
    ...(init?.method !== undefined ? { method: init.method } : {}),
    ...(init?.headers !== undefined ? { headers: init.headers } : {}),
    ...(reqBody !== undefined ? { body: reqBody } : {}),
  });
};

/**
 * Safari FairPlay Streaming (FPS) certificate + SPC/CKC license exchange
 * controller with bounded cert TTL/rotation retry and HDCP 2.2 -> 1.4 resolution downgrade enforcement.
 */
export const createFairPlayController = (options: {
  certificateUrl: string;
  licenseUrl: string;
  headers?: Record<string, string>;
  fetchImpl?: FairPlayFetchLike;
  certTtlMs?: number;
  now?: () => number;
}): FairPlayController => {
  const {
    certificateUrl,
    licenseUrl,
    headers = {},
    fetchImpl,
    certTtlMs = DEFAULT_FAIRPLAY_CERT_TTL_MS,
    now = () => Date.now(),
  } = options;
  let cachedCert: Uint8Array | null = null;
  let certExpiresAtMs = 0;
  let pendingCertFetch: Promise<Uint8Array> | null = null;

  const doFetch: FairPlayFetchLike = fetchImpl ?? defaultFairPlayFetch;

  const clearCertificateCache = (): void => {
    cachedCert = null;
    certExpiresAtMs = 0;
  };

  const fetchAppCertificate = async (opts: { forceRefresh?: boolean } = {}): Promise<Uint8Array> => {
    if (!opts.forceRefresh && cachedCert && (certTtlMs <= 0 || now() < certExpiresAtMs)) {
      return cachedCert;
    }
    if (!opts.forceRefresh && pendingCertFetch) return pendingCertFetch;

    const req = (async (): Promise<Uint8Array> => {
      const res = await doFetch(certificateUrl, { method: 'GET', headers });
      if (!res.ok) throw new Error(`FairPlay certificate fetch failed (${res.status})`);
      cachedCert = new Uint8Array(await res.arrayBuffer());
      certExpiresAtMs = certTtlMs > 0 ? now() + certTtlMs : Number.POSITIVE_INFINITY;
      return cachedCert;
    })();

    pendingCertFetch = req;
    return req.finally(() => {
      if (pendingCertFetch === req) pendingCertFetch = null;
    });
  };

  const exchangeSpcForCkc = async (spcPayload: Uint8Array, contentId: string): Promise<Uint8Array> => {
    if (!(spcPayload instanceof Uint8Array) || spcPayload.byteLength === 0) {
      throw new Error('FairPlay SPC payload must be a non-empty Uint8Array');
    }
    const normalizedId = extractFairPlayContentId(contentId);
    if (!normalizedId) throw new Error('FairPlay contentId must be non-empty');

    const reqInit = {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', 'X-FairPlay-Content-Id': normalizedId, ...headers },
      body: spcPayload,
    };
    let res = await doFetch(licenseUrl, reqInit);

    if (!res.ok && (res.status === 401 || res.status === 403 || res.status === 412)) {
      clearCertificateCache();
      await fetchAppCertificate({ forceRefresh: true }).catch(() => undefined);
      res = await doFetch(licenseUrl, reqInit);
    }

    if (!res.ok) throw new Error(`FairPlay CKC exchange failed (${res.status})`);
    return new Uint8Array(await res.arrayBuffer());
  };

  return Object.freeze({
    fetchAppCertificate,
    clearCertificateCache,
    exchangeSpcForCkc,
    resolveHdcpCap: resolveHdcpResolutionCap,
  });
};
