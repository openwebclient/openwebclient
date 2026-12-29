import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getScreenSize } from '#device-profiles/supportedDevices/default/getScreenSize';

describe('supportedDevices/default/getScreenSize', () => {
  it('prefers innerWidth/innerHeight, falls back to screen dimensions, and defaults to 1920x1080', () => {
    assert.deepEqual(getScreenSize({ innerWidth: 1280, innerHeight: 720 }), { width: 1280, height: 720 });
    assert.deepEqual(getScreenSize({ screen: { width: 3840, height: 2160 } }), { width: 3840, height: 2160 });
    assert.deepEqual(getScreenSize(null), { width: 1920, height: 1080 });
  });
});
