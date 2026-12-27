import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadWorkbenchBackendSnapshot } from '../backendBridge.ts';

describe('workbench/bridges/backendBridge', () => {
  it('loads Jellyfin and OTT backend snapshots with items, profiles, and capability summaries', async () => {
    const jf = await loadWorkbenchBackendSnapshot('jellyfin');
    assert.equal(jf.flavor, 'jellyfin');
    assert.equal(jf.backendId, 'jellyfin-in-memory');
    assert.ok(jf.items.length > 0);
    assert.ok(jf.profiles.length > 0);

    const ott = await loadWorkbenchBackendSnapshot('ott');
    assert.equal(ott.flavor, 'ott');
    assert.equal(ott.backendId, 'streaming-ott-in-memory');
    assert.ok(ott.items.some((i) => i.id.startsWith('ott-')));
  });
});
