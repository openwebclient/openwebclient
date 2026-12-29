import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice } from '#device-profiles/enums';
import { getDeviceContext } from '#device-profiles/supportedDevices/tizen/getDeviceContext';

describe('supportedDevices/tizen/getDeviceContext', () => {
  it('marks Tizen 3/4 as legacy low-spec devices and configures Samsung Smart TV profile', () => {
    const legacy = getDeviceContext({ userAgent: 'SMART-TV; Tizen 4.0' });
    assert.equal(legacy.targetId, DeployedDevice.TIZEN);
    assert.equal(legacy.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(legacy.isAnOldDevice, true);
    assert.equal(legacy.playbackProfile.reduceVideoMemory, true);

    const modern = getDeviceContext({ userAgent: 'SMART-TV; Tizen 7.0' });
    assert.equal(modern.isAnOldDevice, false);
    assert.deepEqual(modern.backKeyCodes, [10009, 27, 8]);
  });
});
