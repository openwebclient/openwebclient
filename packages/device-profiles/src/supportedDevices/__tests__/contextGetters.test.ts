import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DeployedDeviceKey } from '#device-profiles/enums';
import { DEVICE_CONTEXT_GETTERS } from '#device-profiles/supportedDevices/contextGetters';

describe('supportedDevices/contextGetters', () => {
  it('registers context getters for all 14 supported platform families', () => {
    const keys = Object.keys(DEVICE_CONTEXT_GETTERS);
    for (const expected of Object.values(DeployedDeviceKey)) {
      assert.ok(keys.includes(expected), `missing getter for ${expected}`);
    }
  });
});
