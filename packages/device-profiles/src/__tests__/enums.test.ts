import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CLIENT_CLASSES,
  DRM,
  DeployedDevice,
  DeployedDeviceKey,
  DeviceUserAgent,
  FetchDeviceInfoStatus,
  WebAPIEnum,
  isClientClass,
  isDeployedDevice,
} from '#device-profiles/enums';

describe('platform/enums', () => {
  it('freezes all 14 deployed devices, client classes, DRM systems, and status enums', () => {
    assert.equal(Object.values(DeployedDevice).length, 14);
    assert.deepEqual(DeployedDeviceKey, DeployedDevice);
    assert.equal(CLIENT_CLASSES.SMART_TV, 'smart-tv');
    assert.equal(DRM.WIDEVINE, 'com.widevine.alpha');
    assert.equal(DeviceUserAgent.TIZEN_BASE, 'tizen');
    assert.equal(WebAPIEnum.WEBOS, 'webos');
    assert.equal(FetchDeviceInfoStatus.SUCCEEDED, 'succeeded');
    assert.equal(Object.isFrozen(DeployedDevice), true);
  });

  it('validates runtime values via isDeployedDevice and isClientClass guards', () => {
    assert.equal(isDeployedDevice('tizen'), true);
    assert.equal(isDeployedDevice('titanos'), true);
    assert.equal(isDeployedDevice('roku'), false);
    assert.equal(isDeployedDevice(42), false);

    assert.equal(isClientClass('smart-tv'), true);
    assert.equal(isClientClass('console'), true);
    assert.equal(isClientClass('wearable'), false);
  });
});
