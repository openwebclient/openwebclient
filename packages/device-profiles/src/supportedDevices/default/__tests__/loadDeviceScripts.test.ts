import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadDeviceScripts } from '#device-profiles/supportedDevices/default/loadDeviceScripts';

describe('supportedDevices/default/loadDeviceScripts', () => {
  it('resolves cleanly as a no-op promise on default browser targets', async () => {
    await assert.doesNotReject(() => loadDeviceScripts());
  });
});
