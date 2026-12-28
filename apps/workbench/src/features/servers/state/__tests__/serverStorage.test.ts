import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  readPersistedServerState,
  writePersistedServerState,
  type ServerStorageLike,
} from '../serverStorage.ts';

describe('workbench/features/servers/serverStorage', () => {
  it('filters malformed entries and persists valid server profiles safely', () => {
    const map = new Map<string, string>();
    const storage: ServerStorageLike = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => {
        map.set(k, v);
      },
    };

    writePersistedServerState(storage, 's1', [
      {
        id: 's1',
        name: 'Home',
        targetUrl: 'http://127.0.0.1:8096',
        gatewayUrl: 'https://bridge.example.invalid',
        mode: 'gateway',
        flavor: 'jellyfin',
      },
    ]);

    const loaded = readPersistedServerState(storage);
    assert.equal(loaded.activeId, 's1');
    assert.equal(loaded.servers?.length, 1);
    assert.equal(loaded.servers?.[0]?.mode, 'gateway');

    map.set('openclient:workbench:servers:v1', '{broken-json');
    assert.deepEqual(readPersistedServerState(storage), {});
  });
});
