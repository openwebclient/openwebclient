import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDeviceKey } from '#device-profiles/enums';
import { PLATFORM_PROFILES } from '#device-profiles/profiles';

describe('platform/profiles', () => {
  it('synthesizes frozen capability profiles for all 14 DeployedDeviceKey targets', () => {
    assert.equal(Object.keys(PLATFORM_PROFILES).length, 14);
    assert.equal(Object.isFrozen(PLATFORM_PROFILES), true);

    for (const key of Object.values(DeployedDeviceKey)) {
      const profile = PLATFORM_PROFILES[key];
      assert.ok(profile, `missing PLATFORM_PROFILES entry for ${key}`);
      assert.equal(profile.targetId, key);
    }
    assert.equal(PLATFORM_PROFILES[DeployedDeviceKey.TIZEN]?.clientClass, CLIENT_CLASSES.SMART_TV);
  });
});
