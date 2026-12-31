import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DRM_ERROR_CODES,
  DRM_KEY_STATUSES,
  DRM_KEY_SYSTEMS,
  HDCP_VERSIONS,
  isDrmKeyStatus,
  isDrmKeySystem,
  isHdcpVersion,
} from '#playback-drm/drmEnums';

describe('drmEnums', () => {
  it('freezes enum registries and validates key systems, HDCP tiers, and key statuses', () => {
    assert.equal(Object.isFrozen(DRM_KEY_SYSTEMS), true);
    assert.equal(Object.isFrozen(HDCP_VERSIONS), true);
    assert.equal(Object.isFrozen(DRM_KEY_STATUSES), true);
    assert.equal(Object.isFrozen(DRM_ERROR_CODES), true);

    assert.equal(isDrmKeySystem(DRM_KEY_SYSTEMS.WIDEVINE), true);
    assert.equal(isDrmKeySystem(DRM_KEY_SYSTEMS.FAIRPLAY), true);
    assert.equal(isDrmKeySystem('com.unknown.drm'), false);
    assert.equal(isDrmKeySystem(null), false);

    assert.equal(isHdcpVersion(HDCP_VERSIONS.HDCP_2_2), true);
    assert.equal(isHdcpVersion(HDCP_VERSIONS.HDCP_1_4), true);
    assert.equal(isHdcpVersion(HDCP_VERSIONS.NONE), true);
    assert.equal(isHdcpVersion('hdcp-3.0'), false);

    assert.equal(isDrmKeyStatus(DRM_KEY_STATUSES.USABLE), true);
    assert.equal(isDrmKeyStatus(DRM_KEY_STATUSES.OUTPUT_RESTRICTED), true);
    assert.equal(isDrmKeyStatus(DRM_KEY_STATUSES.INTERNAL_ERROR), true);
    assert.equal(isDrmKeyStatus('bogus-status'), false);
  });
});
