import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getL1Extension, hasL1Capability, VOD_LIBRARY_CAPABILITY } from '@openwebclient/backend-contract/l1';
import { createMockConformanceAdapter } from '../mockProvider.ts';

describe('Conformance mockProvider (#170)', () => {
  it('builds deterministic zero-network adapters with optional L1 VodLibraryExtension', async () => {
    const basic = createMockConformanceAdapter({ flavor: 'jellyfin' });
    assert.equal(basic.id, 'jellyfin-in-memory');
    assert.equal(hasL1Capability(basic, VOD_LIBRARY_CAPABILITY), false);

    const withVod = createMockConformanceAdapter({ flavor: 'streaming-ott', enableL1Vod: true });
    assert.equal(withVod.id, 'streaming-ott-in-memory');
    assert.equal(hasL1Capability(withVod, VOD_LIBRARY_CAPABILITY), true);
    const vod = getL1Extension(withVod, VOD_LIBRARY_CAPABILITY);
    assert.ok(vod);
    const series = await vod.getSeries('ser-9');
    assert.equal(series?.id, 'ser-9');
    const state = await vod.updatePlayState('ep-1', { positionSec: 90, played: true });
    assert.equal(state.positionSec, 90);
    assert.equal(state.played, true);
  });
});
