import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PROBE_TIMEOUT_MS, probeServerReachability } from '../reachabilityProbe.ts';

describe('transport/reachabilityProbe', () => {
  it('fast-fails in < 1500ms with maxRetries: 0 when fetch hangs', async () => {
    let calls = 0;
    const hangingFetch = (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        calls += 1;
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });

    const started = Date.now();
    const res = await probeServerReachability({
      origin: 'http://192.168.1.99:8096',
      fetchImpl: hangingFetch,
      timeoutMs: 80,
    });
    const elapsed = Date.now() - started;

    assert.equal(DEFAULT_PROBE_TIMEOUT_MS, 1500);
    assert.equal(calls, 1);
    assert.equal(res.reachable, false);
    if (!res.reachable) {
      assert.equal(res.errorCode, 'ERR-NET-002');
      assert.equal(res.retryable, true);
    }
    assert.ok(elapsed < 1500, `Expected < 1500ms, got ${elapsed}ms`);
  });

  it('maps 401/403 to ERR-AUTH-001, network errors to ERR-NET-001, and 200 to reachable: true', async () => {
    const authRes = await probeServerReachability({
      origin: 'https://media.example.com',
      fetchImpl: async () => new Response('Unauthorized', { status: 401 }),
    });
    assert.equal(authRes.reachable, false);
    if (!authRes.reachable) assert.equal(authRes.errorCode, 'ERR-AUTH-001');

    const netRes = await probeServerReachability({
      origin: 'https://media.example.com',
      fetchImpl: async () => {
        throw new Error('ECONNREFUSED');
      },
    });
    assert.equal(netRes.reachable, false);
    if (!netRes.reachable) assert.equal(netRes.errorCode, 'ERR-NET-001');

    const okRes = await probeServerReachability({
      origin: 'https://media.example.com',
      fetchImpl: async () => new Response(JSON.stringify({ ServerName: 'JF' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    });
    assert.equal(okRes.reachable, true);
    assert.equal(okRes.status, 200);
  });
});
