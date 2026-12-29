import { pickStrings, toStringRecord } from '@openwebclient/primitives/guards';
import type {
  BexErrorCode,
  BexGateAction,
  BexUiGateState,
  PlaybackAuthorizationResult,
  SecurityPlaneEnvelope,
  ZeroTrustSession,
} from './types.ts';

/** Canonical Security Plane business-restriction and replay-revocation error codes. */
export const BEX_ERROR_CODES = Object.freeze({
  STREAM_LIMIT_REACHED: 'BEX-STREAM-LIMIT-REACHED',
  PREMIUM_REQUIRED: 'BEX-PREMIUM-REQUIRED',
  MATURED_CONTENT: 'BEX-MATURED-CONTENT',
  GEO_LOCATION: 'BEX-GEO-LOCATION',
  TOKEN_REUSE_REVOKED: 'TOKEN_REUSE_REVOKED',
} as const);

type GateRow = readonly [BexErrorCode, 403 | 429, string, BexGateAction, string, number?];

const BEX_ROWS: readonly GateRow[] = [
  [BEX_ERROR_CODES.STREAM_LIMIT_REACHED, 429, 'Stream Limit Reached', 'release-other-stream', 'Release Stream'],
  [BEX_ERROR_CODES.PREMIUM_REQUIRED, 403, 'Premium Required', 'upgrade-plan', 'Upgrade Plan'],
  [BEX_ERROR_CODES.MATURED_CONTENT, 403, 'Maturity PIN Required', 'enter-maturity-pin', 'Enter PIN', 4],
  [BEX_ERROR_CODES.GEO_LOCATION, 403, 'Region Restricted', 'dismiss-geo-notice', 'Region Info'],
];

const readStr = (v: unknown, fb = ''): string => (typeof v === 'string' && v.trim() ? v.trim() : fb);
const readNum = (v: unknown, fb: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fb);

/** Extracts the structured `data.errorCode` string from a Security Plane envelope. */
export const extractSecurityErrorCode = (env: SecurityPlaneEnvelope | null | undefined): string | null => {
  return readStr(env?.data?.['errorCode']) || null;
};

/** Returns `true` when an auth envelope signals OAuth 2.1 refresh-token replay revocation. */
export const isReplayRevokedEnvelope = (env: SecurityPlaneEnvelope | null | undefined): boolean => {
  return env?.code === 401 && extractSecurityErrorCode(env) === BEX_ERROR_CODES.TOKEN_REUSE_REVOKED;
};

/** Returns `true` for transient network/upstream auth statuses that must preserve the active session. */
export const isTransientAuthStatus = (code: number): boolean => {
  return code === 0 || code === 408 || code === 429 || code >= 500;
};

/** Maps a Security Plane `BEX-*` error envelope into a UI gate descriptor (`null` for non-BEX responses). */
export const mapBexUiGate = (env: SecurityPlaneEnvelope | null | undefined): BexUiGateState | null => {
  const raw = extractSecurityErrorCode(env);
  const row = raw ? BEX_ROWS.find(([c]) => c === raw) : undefined;
  if (!row) return null;

  const [code, httpStatus, title, ctaAction, ctaLabel, pinLength] = row;
  const message = env?.message?.trim() || title;
  const isLimit = code === BEX_ERROR_CODES.STREAM_LIMIT_REACHED;
  const max = isLimit ? readNum(env?.data?.['maxConcurrentStreams'], Number(/\((\d+)\)/.exec(message)?.[1] ?? -1)) : -1;
  const active = isLimit ? readNum(env?.data?.['activeStreams'], max) : -1;

  return {
    blocked: true,
    code,
    httpStatus,
    title,
    message,
    ctaAction,
    ctaLabel,
    ...(pinLength ? { requiresPin: true, pinLength } : {}),
    ...(active >= 0 ? { activeStreams: Math.floor(active) } : {}),
    ...(max >= 0 ? { maxConcurrentStreams: Math.floor(max) } : {}),
  };
};

/** Parses a token-pair payload from `/v1/device-auth/token` or `/v1/tokens/refresh`. */
export const parseZeroTrustSession = (
  data: Record<string, unknown> | undefined,
  prev?: ZeroTrustSession | null,
): ZeroTrustSession | null => {
  const accessToken = readStr(data?.['accessToken'], prev?.accessToken ?? '');
  const refreshToken = readStr(data?.['refreshToken']);
  const familyId = readStr(data?.['familyId'], prev?.familyId ?? '');
  if (!accessToken || !refreshToken || !familyId) return null;

  return {
    accessToken,
    refreshToken,
    familyId,
    generation: readNum(data?.['generation'], (prev?.generation ?? 0) + 1),
    expiresInSec: readNum(data?.['expiresInSec'], prev?.expiresInSec ?? 900),
  };
};

/** Maps a `/v1/playback/authorize` HTTP envelope into a structured grant or `BEX-*` gate result. */
export const mapPlaybackAuthorization = (env: SecurityPlaneEnvelope): PlaybackAuthorizationResult => {
  if (env.code === 200) {
    const d = env.data ?? {};
    const parsedCookies = toStringRecord(d['edgeSignedCookies'] ?? d['cloudfrontCookies']);
    return {
      authorized: true,
      statusCode: 200,
      message: env.message,
      ...pickStrings(d, ['leaseId', 'signedManifestUrl', 'playbackToken', 'drmLicenseToken'], true),
      ...(parsedCookies !== undefined ? { edgeSignedCookies: parsedCookies, cloudfrontCookies: parsedCookies } : {}),
    };
  }

  const gate = mapBexUiGate(env);
  return {
    authorized: false,
    statusCode: env.code,
    ...(gate ? { gate } : {}),
    message: gate?.message || env.message || 'Denied.',
  };
};
