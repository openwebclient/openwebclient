import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_TIZEN_MEDIA_KEYS, registerTizenMediaKeys } from '#device-profiles/oemHooks/tizenKeyRegistration';

describe('registerTizenMediaKeys', () => {
  it('registers batch keys with fallback to legacy per-key registration and idempotent unregister', () => {
    const batchCalls: string[][] = [];
    const regBatch = registerTizenMediaKeys({
      tvInputDevice: {
        registerKeyBatch: (keys) => batchCalls.push(['reg', ...keys]),
        unregisterKeyBatch: (keys) => batchCalls.push(['unreg', ...keys]),
      },
    });
    assert.equal(regBatch.usedBatchApi, true);
    assert.deepEqual(regBatch.registeredKeys, DEFAULT_TIZEN_MEDIA_KEYS);
    regBatch.unregister();
    regBatch.unregister();
    assert.equal(batchCalls.length, 2);

    const singleCalls: string[] = [];
    const regSingle = registerTizenMediaKeys({
      keys: ['MediaPlay', 'MediaStop'],
      tvInputDevice: {
        registerKey: (k) => singleCalls.push(`+${k}`),
        unregisterKey: (k) => singleCalls.push(`-${k}`),
      },
    });
    assert.equal(regSingle.usedBatchApi, false);
    regSingle.unregister();
    assert.deepEqual(singleCalls, ['+MediaPlay', '+MediaStop', '-MediaPlay', '-MediaStop']);
  });
});
