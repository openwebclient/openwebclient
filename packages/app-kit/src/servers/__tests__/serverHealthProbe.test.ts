import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classifyServerProbeError, normalizeServerUrl, probeServerHealth } from '../serverHealthProbe.ts';

describe('app-kit/servers/serverHealthProbe', () => {
  it('normalizes URLs and probes upstream health with structured error classification', async () => {
    assert.equal(normalizeServerUrl('not-a-url'), null);
    assert.equal(classifyServerProbeError(new Error('abort timeout'), 'https://a.invalid').errorCode, 'TIMEOUT');
    assert.equal(classifyServerProbeError(new Error('fetch failed'), 'http://example.invalid', 'https://app.invalid').errorCode, 'MIXED_CONTENT');

    const ok = await probeServerHealth({
      serverUrl: 'https://jf.invalid/',
      fetchImpl: async () => new Response(JSON.stringify({ ServerName: 'Home Media', Version: '10.9.11' }), { status: 200 }),
    });
    assert.equal(ok.ok, true);
    assert.equal(ok.serverName, 'Home Media');
    assert.equal(ok.version, '10.9.11');
  });
});
