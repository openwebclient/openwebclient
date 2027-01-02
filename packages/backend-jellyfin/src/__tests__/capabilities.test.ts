import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  JELLYFIN_CAPABILITIES,
  buildJellyfinDeviceProfile,
} from '#jellyfin/capabilities';

describe('JELLYFIN_CAPABILITIES & buildJellyfinDeviceProfile', () => {
  it('should advertise Jellyfin server capabilities and build bitrate-aware device profiles', () => {
    assert.equal(JELLYFIN_CAPABILITIES.quickConnect, true);
    assert.equal(JELLYFIN_CAPABILITIES.dvrTimers, true);
    assert.equal(JELLYFIN_CAPABILITIES.syncPlay, true);
    assert.equal(JELLYFIN_CAPABILITIES.multiProfile, false);

    const defaultProfile = buildJellyfinDeviceProfile({ deviceName: 'Browser Client' });
    assert.equal(defaultProfile.Name, 'Browser Client');
    assert.equal(defaultProfile.MaxStreamingBitrate, 12_000_000);
    assert.ok(defaultProfile.SubtitleProfiles.some((s) => s.Format === 'ass'));
    for (const bitmapCodec of ['pgssub', 'dvdsub', 'sub', 'dvbsub']) {
      assert.ok(
        defaultProfile.SubtitleProfiles.some((s) => s.Format === bitmapCodec && s.Method === 'Drop'),
        `Expected Method: Drop for ${bitmapCodec}`,
      );
    }

    const tvProfile = buildJellyfinDeviceProfile({
      deviceName: 'Fallback',
      deviceContext: {
        label: 'Samsung Tizen TV',
        playbackProfile: {
          maxBitrateKbps: 20_000,
          bufferGoalSec: 20,
          gapJumpToleranceSec: 0.5,
          lowMemoryMode: false,
          reduceVideoMemory: false,
          legacyDeviceCompatibility: false,
          adVideoFormats: ['mp4'],
          adVideoMaxResolution: 1080,
          adVideoMaxBitrate: 5000,
          drmSystems: ['com.widevine.alpha'],
        },
      },
    });
    assert.equal(tvProfile.Name, 'Samsung Tizen TV');
    assert.equal(tvProfile.MaxStreamingBitrate, 20_000_000);
  });
});
