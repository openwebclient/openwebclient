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

  it('falls back to per-key registration when batch throws and survives unsupported firmware keys', () => {
    const singleCalls: string[] = [];
    const reg = registerTizenMediaKeys({
      keys: ['MediaPlay', 'UnsupportedKey', 'MediaStop'],
      tvInputDevice: {
        registerKeyBatch: () => { throw new Error('NOT_SUPPORTED'); },
        unregisterKeyBatch: () => { throw new Error('NOT_SUPPORTED'); },
        registerKey: (k) => {
          if (k === 'UnsupportedKey') throw new Error('INVALID_PARAMETER');
          singleCalls.push(`+${k}`);
        },
        unregisterKey: (k) => {
          if (k === 'MediaStop') throw new Error('CLEANUP_ERR');
          singleCalls.push(`-${k}`);
        },
      },
    });
    assert.equal(reg.usedBatchApi, false);
    assert.deepEqual(reg.registeredKeys, ['MediaPlay', 'MediaStop']);
    reg.unregister();
    assert.deepEqual(singleCalls, ['+MediaPlay', '+MediaStop', '-MediaPlay']);
  });

  it('degrades to safe no-op when tvInputDevice is null and uses DEFAULT_TIZEN_MEDIA_KEYS for empty keys', () => {
    const empty = registerTizenMediaKeys({ tvInputDevice: null, keys: [] });
    assert.equal(empty.usedBatchApi, false);
    assert.deepEqual(empty.registeredKeys, []);
    empty.unregister();

    const batchCalls: string[][] = [];
    const fallbackDefault = registerTizenMediaKeys({
      keys: [],
      tvInputDevice: { registerKeyBatch: (k) => batchCalls.push([...k]) },
    });
    assert.deepEqual(fallbackDefault.registeredKeys, DEFAULT_TIZEN_MEDIA_KEYS);
    assert.equal(batchCalls.length, 1);
  });
});
