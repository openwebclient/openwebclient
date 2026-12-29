import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONSOLE_VIDEO_CAPABILITY_PROFILE,
  DEFAULT_DEVICE_TYPE,
  DEFAULT_VIDEO_CAPABILITY_PROFILE,
  LOW_SPEC_VIDEO_CAPABILITY_PROFILE,
  MOBILE_VIDEO_CAPABILITY_PROFILE,
  NOT_SET_CONSTANT,
  SMART_TV_VIDEO_CAPABILITY_PROFILE,
} from '#device-profiles/constants/device';

describe('constants/device', () => {
  it('defines frozen capability tiers across desktop, mobile, smart-tv, low-spec, and console targets', () => {
    assert.equal(NOT_SET_CONSTANT, 'NOT_SET');
    assert.equal(DEFAULT_DEVICE_TYPE, 'desktop-web');
    assert.equal(DEFAULT_VIDEO_CAPABILITY_PROFILE.maxBitrateKbps, 16000);
    assert.equal(MOBILE_VIDEO_CAPABILITY_PROFILE.maxBitrateKbps, 8000);
    assert.equal(SMART_TV_VIDEO_CAPABILITY_PROFILE.lowMemoryMode, true);
    assert.equal(LOW_SPEC_VIDEO_CAPABILITY_PROFILE.reduceVideoMemory, true);
    assert.equal(CONSOLE_VIDEO_CAPABILITY_PROFILE.maxBitrateKbps, 15000);
    assert.equal(Object.isFrozen(DEFAULT_VIDEO_CAPABILITY_PROFILE), true);
  });
});
