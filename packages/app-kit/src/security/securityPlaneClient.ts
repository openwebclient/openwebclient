import { isRecord, safeJsonParse } from '@openwebclient/primitives/guards';
import type {
  SecurityPlaneApproveRequest,
  SecurityPlaneClient,
  SecurityPlaneClientOptions,
  SecurityPlaneEnvelope,
  SecurityPlanePlaybackRequest,
} from './types.ts';

/** Creates an HTTP DI client speaking the OpenClient Security Plane OpenAPI contract. */
export const createSecurityPlaneClient = (options: SecurityPlaneClientOptions): SecurityPlaneClient => {
  const baseUrl = typeof options?.baseUrl === 'string' ? options.baseUrl.trim().replace(/\/+$/, '') : '';
  if (!baseUrl) throw new TypeError('baseUrl is required.');

  const fetchFn = options.fetchImpl ?? globalThis.fetch;

  const request = async (
    method: string,
    path: string,
    body?: object,
    headers: Record<string, string> = {},
  ): Promise<SecurityPlaneEnvelope> => {
    const res = await fetchFn(`${baseUrl}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const raw = await res.text();
    const parsed = raw ? safeJsonParse(raw) : null;
    const r = isRecord(parsed) ? parsed : null;

    const code = r && typeof r['code'] === 'number' ? r['code'] : res.status;
    const type = r && typeof r['type'] === 'string' ? r['type'] : 'HttpError';
    const message = r && typeof r['message'] === 'string' ? r['message'] : (raw.slice(0, 160) || res.statusText || 'Error');
    const data = r && isRecord(r['data']) ? r['data'] : undefined;
    return { code, type, message, ...(data !== undefined ? { data } : {}) };
  };

  const post = (path: string, body: object, headers?: Record<string, string>) => request('POST', path, body, headers);

  return {
    startDeviceAuth: (deviceId: string, clientClass = 'smart-tv') => post('/v1/device-auth/start', { deviceId, clientClass }),
    approveDeviceCode: (payload: SecurityPlaneApproveRequest) => post('/v1/device-auth/approve', payload),
    exchangeDeviceCode: (deviceCode: string) => post('/v1/device-auth/token', { deviceCode }),
    rotateRefreshToken: (familyId: string, refreshToken: string) => post('/v1/tokens/refresh', { familyId, refreshToken }),
    authorizePlayback: ({ accessToken, ...payload }: SecurityPlanePlaybackRequest) =>
      post('/v1/playback/authorize', payload, { authorization: `Bearer ${accessToken}` }),
    heartbeatLease: (userId: string, leaseId: string) => post('/v1/playback/heartbeat', { userId, leaseId }),
    releaseLease: (userId: string, leaseId: string) =>
      request('DELETE', `/v1/playback/leases/${encodeURIComponent(leaseId)}?userId=${encodeURIComponent(userId)}`),
  };
};
