import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice, DeployedDeviceKey } from '#device-profiles/enums';
import {
  getDeviceContext,
  getIsVizioAPIPresent,
  getIsVizioDevice,
  getIsVizioUserAgent,
} from '#device-profiles/supportedDevices/vizio/getDeviceContext';

describe('supportedDevices/vizio', () => {
  it('detects Vizio SmartCast via key/API/UA and builds Smart TV context', () => {
    assert.equal(getIsVizioAPIPresent({ VIZIO: {} }), true);
    assert.equal(getIsVizioAPIPresent({}), false);
    assert.equal(getIsVizioUserAgent('Vizio SmartCast'), true);
    assert.equal(getIsVizioDevice({ deployedDeviceKey: DeployedDeviceKey.VIZIO }), true);
    assert.equal(getIsVizioDevice({ userAgent: 'Desktop', runtimeGlobal: {} }), false);

    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.VIZIO);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.manufacturer, 'Vizio');
  });
});
