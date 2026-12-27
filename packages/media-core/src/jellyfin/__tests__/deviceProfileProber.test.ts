import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { probeBrowserDeviceProfile } from '#src/jellyfin/deviceProfileProber';

describe('probeBrowserDeviceProfile', () => {
  it('probes live browser MediaCapabilities codecs and WASM libass subtitle profile', async () => {
    const profile = await probeBrowserDeviceProfile({
      supportsLibassWasm: true,
      mediaCapabilities: {
        async decodingInfo(cfg) {
          const ct = cfg.video?.contentType || cfg.audio?.contentType || '';
          return { supported: ct.includes('avc1') || ct.includes('vp09') || ct.includes('av01') || ct.includes('mp4a') || ct.includes('opus') };
        },
      },
    });
    assert.ok(profile.SupportedCodecs.video.includes('av1'));
    assert.ok(profile.SupportedCodecs.audio.includes('opus'));
    assert.equal(profile.SubtitleProfiles.find((s) => s.Format === 'ass')?.Method, 'External');
  });

  it('probes HTMLMediaElement.canPlayType and falls back safely when decodingInfo throws', async () => {
    const profile = await probeBrowserDeviceProfile({
      canPlayType: (mime) => (mime.includes('avc1') || mime.includes('mp4a') ? 'probably' : ''),
      supportsLibassWasm: false,
    });
    assert.ok(Array.isArray(profile.DirectPlayProfiles));
    assert.equal(profile.SubtitleProfiles.find((s) => s.Format === 'ass')?.Method, 'Encode');

    const fallbackProfile = await probeBrowserDeviceProfile({
      mediaCapabilities: {
        async decodingInfo() { throw new Error('probe error'); },
      },
    });
    assert.deepEqual(fallbackProfile.SupportedCodecs.video, ['h264']);
    assert.deepEqual(fallbackProfile.SupportedCodecs.audio, ['aac']);
  });
});
