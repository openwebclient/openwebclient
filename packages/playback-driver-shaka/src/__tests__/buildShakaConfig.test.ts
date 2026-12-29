import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildShakaConfig } from '#playback-driver-shaka/buildShakaConfig';

describe('buildShakaConfig', () => {
  it('tunes buffering for low-memory devices and merges Widevine, PlayReady, FairPlay, and custom DRM servers', () => {
    const lowMem = buildShakaConfig(
      { maxBitrateKbps: 6000, bufferGoalSec: 10, lowMemoryMode: true, gapJumpToleranceSec: 1 },
      {
        widevineUrl: 'https://drm.example/wv',
        playreadyUrl: 'https://drm.example/pr',
        fairplayUrl: 'https://drm.example/fp',
        servers: { 'org.w3.clearkey': 'https://drm.example/ck' },
      },
    );
    assert.equal(lowMem.abr.restrictions.maxBandwidth, 6_000_000);
    assert.equal(lowMem.streaming.rebufferingGoal, 2);
    assert.equal(lowMem.streaming.bufferBehind, 12);
    assert.equal(lowMem.streaming.retryParameters.maxAttempts, 4);
    assert.equal(Object.keys(lowMem.drm?.servers ?? {}).length, 4);
  });
});
