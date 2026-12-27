import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getFreePort, isRecord, sleep } from '../cdpClient.ts';

describe('cdpClient', () => {
  it('validates plain records and allocates an ephemeral localhost TCP port', async () => {
    assert.equal(isRecord({ a: 1 }), true);
    assert.equal(isRecord(null), false);
    assert.equal(isRecord([1, 2]), false);
    assert.equal(isRecord('str'), false);

    const port = await getFreePort();
    assert.ok(Number.isInteger(port) && port > 0);
    await sleep(1);
  });
});
