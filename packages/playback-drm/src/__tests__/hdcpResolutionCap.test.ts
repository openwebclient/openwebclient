import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HDCP_VERSIONS } from '#playback-drm/drmEnums';
import { resolveHdcpResolutionCap } from '#playback-drm/hdcpResolutionCap';

describe('hdcpResolutionCap', () => {
  it('resolves frozen 4K, 1080p, and 720p caps across HDCP 2.2, 1.4, and none tiers', () => {
    const cap22 = resolveHdcpResolutionCap(HDCP_VERSIONS.HDCP_2_2);
    assert.equal(Object.isFrozen(cap22), true);
    assert.deepEqual(cap22, { hdcp: 'hdcp-2.2', maxHeight: 2160, maxBitrateKbps: 25000, downgraded: false });

    const cap14 = resolveHdcpResolutionCap(HDCP_VERSIONS.HDCP_1_4);
    assert.equal(Object.isFrozen(cap14), true);
    assert.deepEqual(cap14, { hdcp: 'hdcp-1.4', maxHeight: 1080, maxBitrateKbps: 8000, downgraded: true });

    const capNone = resolveHdcpResolutionCap(HDCP_VERSIONS.NONE);
    assert.equal(Object.isFrozen(capNone), true);
    assert.deepEqual(capNone, { hdcp: 'none', maxHeight: 720, maxBitrateKbps: 3500, downgraded: true });
  });
});
