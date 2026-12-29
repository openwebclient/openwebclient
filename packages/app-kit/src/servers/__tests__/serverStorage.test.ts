import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readPersistedServerState, writePersistedServerState, type ServerStorageLike } from '../serverStorage.ts';

describe('app-kit/servers/serverStorage', () => {
  it('writes and reads validated server state under the given storageKey', () => {
    const map = new Map<string, string>();
    const storage: ServerStorageLike = {
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => { map.set(key, value); },
    };

    writePersistedServerState(storage, 'custom:key', 'srv-1', [
      { id: 'srv-1', name: 'Main', targetUrl: 'https://demo.invalid/jf', mode: 'direct', flavor: 'jellyfin' },
      { id: 'srv-2', name: 'GW', targetUrl: 'https://demo.invalid/ott', gatewayUrl: 'https://gw.invalid', mode: 'gateway', flavor: 'ott' },
    ]);

    const read = readPersistedServerState(storage, 'custom:key');
    assert.equal(read.activeId, 'srv-1');
    assert.equal(read.servers?.length, 2);
    assert.equal(read.servers?.[1]?.gatewayUrl, 'https://gw.invalid');
  });

  it('ignores malformed JSON or invalid target origins safely', () => {
    const storage: ServerStorageLike = {
      getItem: () => '{not-json',
      setItem: () => undefined,
    };
    assert.deepEqual(readPersistedServerState(storage, 'k'), {});
    assert.deepEqual(readPersistedServerState(null, 'k'), {});
  });
});
