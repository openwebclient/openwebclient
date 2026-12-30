import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { probeBootReachability } from '../bootReachability.ts';

describe('app-kit/bootstrap/bootReachability', () => {
  it('resolves non-blockingly within timeoutMs when probe hangs', async () => {
    const outcome = await probeBootReachability({
      timeoutMs: 60,
      probe: () => new Promise(() => {}),
    });

    assert.equal(outcome.reachable, false);
    assert.equal(outcome.errorCode, 'ERR-NET-002');
    assert.ok(outcome.elapsedMs < 1500);
  });

  it('returns reachable: true when probe succeeds', async () => {
    const outcome = await probeBootReachability({
      probe: async () => ({ reachable: true, status: 200, elapsedMs: 5 }),
    });
    assert.equal(outcome.reachable, true);
    assert.equal(outcome.errorCode, undefined);
  });
});
