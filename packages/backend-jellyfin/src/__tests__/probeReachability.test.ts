import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJellyfinBackendAdapter } from '../index.ts';

describe('backend-jellyfin/probeReachability', () => {
  it('fast-fails disconnected Jellyfin servers with maxRetries: 0 in < 1500ms', async () => {
    let attempts = 0;
    const adapter = createJellyfinBackendAdapter({
      serverUrl: 'http://10.0.0.55:8096',
      fetchImpl: async () => {
        attempts += 1;
        throw new Error('connect ECONNREFUSED');
      },
    });

    const result = await adapter.auth.probeReachability({ timeoutMs: 250 });
    assert.equal(attempts, 1);
    assert.equal(result.reachable, false);
    if (!result.reachable) assert.equal(result.errorCode, 'ERR-NET-001');
    assert.ok(result.elapsedMs < 1500);
  });
});
