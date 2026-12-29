import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLIENT_CLASSES, DeployedDevice } from '#device-profiles/enums';
import { getDeviceContext } from '#device-profiles/supportedDevices/webos/getDeviceContext';

describe('supportedDevices/webos/getDeviceContext', () => {
  it('builds LG webOS Smart TV context with Magic Remote pointer support', () => {
    const ctx = getDeviceContext();
    assert.equal(ctx.targetId, DeployedDevice.WEBOS);
    assert.equal(ctx.clientClass, CLIENT_CLASSES.SMART_TV);
    assert.equal(ctx.manufacturer, 'LG');
    assert.equal(ctx.supportsPointer, true);
    assert.deepEqual(ctx.backKeyCodes, [461, 27, 8]);
  });
});
