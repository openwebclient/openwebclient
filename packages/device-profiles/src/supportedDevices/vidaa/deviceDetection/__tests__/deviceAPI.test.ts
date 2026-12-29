import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getIsVidaaAPIPresent } from '#device-profiles/supportedDevices/vidaa/deviceDetection/deviceAPI';

describe('supportedDevices/vidaa/deviceDetection/deviceAPI', () => {
  it('detects global Hisense/VIDAA namespaces', () => {
    assert.equal(getIsVidaaAPIPresent({ Hisense_GetFirmWareVersion: () => '1.0' }), true);
    assert.equal(getIsVidaaAPIPresent({ VIDAA: {} }), true);
    assert.equal(getIsVidaaAPIPresent({}), false);
  });
});
