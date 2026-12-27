import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#src/enums';
import { getDeviceContext, getIsSkyDevice } from '#src/supportedDevices/sky/getDeviceContext';

describe('supportedDevices/sky', () => {
  it('detects Sky STBs/TVs and builds Smart TV context', () => {
    assert.equal(getIsSkyDevice({ userAgent: 'Sky Glass SmartTV' }), true);
    assert.equal(getIsSkyDevice({ deployedDeviceKey: DeployedDeviceKey.SKY }), true);
    assert.equal(getIsSkyDevice({ userAgent: 'Desktop' }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.SKY);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.manufacturer, 'Sky');
  });
});
