import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#device-profiles/enums';
import { getDeviceContext, getIsFireboltDevice } from '#device-profiles/supportedDevices/firebolt/getDeviceContext';

describe('supportedDevices/firebolt', () => {
  it('detects Firebolt/RDK targets by UA or global and builds Smart TV context', () => {
    assert.equal(getIsFireboltDevice({ userAgent: 'Mozilla/5.0 Firebolt/1.0' }), true);
    assert.equal(getIsFireboltDevice({ runtimeGlobal: { __firebolt: {} } }), true);
    assert.equal(getIsFireboltDevice({ deployedDeviceKey: DeployedDeviceKey.FIREBOLT }), true);
    assert.equal(getIsFireboltDevice({ userAgent: 'Desktop' }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.FIREBOLT);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.manufacturer, 'Comcast / RDK');
  });
});
