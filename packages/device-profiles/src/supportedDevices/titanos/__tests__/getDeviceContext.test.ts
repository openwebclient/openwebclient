import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#device-profiles/enums';
import { getDeviceContext, getIsTitanOSDevice } from '#device-profiles/supportedDevices/titanos/getDeviceContext';

describe('supportedDevices/titanos', () => {
  it('detects TitanOS TVs and builds Smart TV context', () => {
    assert.equal(getIsTitanOSDevice({ userAgent: 'TitanOS/2.0 SmartTV' }), true);
    assert.equal(getIsTitanOSDevice({ deployedDeviceKey: DeployedDeviceKey.TITANOS }), true);
    assert.equal(getIsTitanOSDevice({ userAgent: 'Desktop' }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.TITANOS);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.manufacturer, 'TitanOS');
  });
});
