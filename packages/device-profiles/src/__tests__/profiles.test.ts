import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CLIENT_CLASSES,
  DeployedDeviceKey,
  DeployedDevice,
} from '#device-profiles/enums';
import { PLATFORM_PROFILES } from '#device-profiles/profiles';
import { DEVICE_CONTEXT_GETTERS } from '../supportedDevices/contextGetters.ts';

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

  it('builds console, TV, and mobile DeviceContext objects via shared context builders', () => {
    const psCtx = DEVICE_CONTEXT_GETTERS[DeployedDeviceKey.PLAYSTATION]({});
    assert.equal(psCtx.targetId, DeployedDevice.PLAYSTATION);
    assert.equal(psCtx.clientClass, CLIENT_CLASSES.CONSOLE);
    assert.equal(psCtx.supportsGamepad, true);
    assert.equal(psCtx.supportsPointer, false);

    const xboxCtx = DEVICE_CONTEXT_GETTERS[DeployedDeviceKey.XBOX]({});
    assert.equal(xboxCtx.targetId, DeployedDevice.XBOX);
    assert.equal(xboxCtx.clientClass, CLIENT_CLASSES.CONSOLE);
    assert.equal(xboxCtx.supportsGamepad, true);
    assert.equal(xboxCtx.supportsTouch, false);

    const claroCtx = DEVICE_CONTEXT_GETTERS[DeployedDeviceKey.CLARO]({});
    assert.equal(claroCtx.targetId, DeployedDevice.CLARO);
    assert.equal(claroCtx.clientClass, CLIENT_CLASSES.SMART_TV);
  });
});
