import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSecurityPlaneClient } from '../securityPlaneClient.ts';

describe('app-kit/security/securityPlaneClient', () => {
  it('validates baseUrl and normalizes Security Plane envelopes across endpoints', async () => {
    assert.throws(() => createSecurityPlaneClient({ baseUrl: '  ' }), /baseUrl is required/);

    const seen: Array<{ url: string; method: string; auth?: string | undefined }> = [];
    const client = createSecurityPlaneClient({
      baseUrl: 'https://sec.example.com/',
      fetchImpl: async (input, init) => {
        const headers: unknown = init?.headers;
        const auth = headers && typeof headers === 'object' ? Reflect.get(headers, 'authorization') : undefined;
        seen.push({ url: String(input), method: init?.method ?? 'GET', ...(typeof auth === 'string' ? { auth } : {}) });
        return new Response(JSON.stringify({ code: 200, type: 'OK', message: 'ok', data: { leaseId: 'L1' } }), { status: 200 });
      },
    });

    const authRes = await client.authorizePlayback({ accessToken: 'tok', mediaId: 'm1' });
    assert.equal(authRes.code, 200);
    assert.equal(authRes.data?.['leaseId'], 'L1');
    assert.equal(seen[0]?.auth, 'Bearer tok');

    await client.releaseLease('user/1', 'lease 1');
    assert.equal(seen[1]?.method, 'DELETE');
    assert.ok(seen[1]?.url.includes('/v1/playback/leases/lease%201?userId=user%2F1'));
  });
});
