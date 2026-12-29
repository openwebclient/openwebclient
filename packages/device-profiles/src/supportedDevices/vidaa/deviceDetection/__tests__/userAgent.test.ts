import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getIsVidaaUserAgent } from '#device-profiles/supportedDevices/vidaa/deviceDetection/userAgent';

describe('supportedDevices/vidaa/deviceDetection/userAgent', () => {
  it('matches VIDAA and Hisense user-agent strings', () => {
    assert.equal(getIsVidaaUserAgent('VIDAA/6.0'), true);
    assert.equal(getIsVidaaUserAgent('Hisense SmartTV'), true);
    assert.equal(getIsVidaaUserAgent('Desktop Chrome'), false);
  });
});
