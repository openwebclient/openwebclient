import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { probeBrowserDeviceProfile } from '#jellyfin/deviceProfileProber';
import { AUDIO_CODEC_PROBES, VIDEO_CODEC_PROBES } from '#jellyfin/profiles/codecProbes';
import {
  AUDIO_DIRECT_CONTAINERS,
  CAPABILITIES_AUDIO_CONTAINERS,
  CAPABILITIES_VIDEO_CONTAINERS,
  DIRECT_PLAY_VIDEO_CONTAINERS,
  JELLYFIN_AUDIO_CODEC,
  JELLYFIN_MEDIA_CONTAINER,
  JELLYFIN_SUBTITLE_METHOD,
  JELLYFIN_VIDEO_CODEC,
} from '#jellyfin/profiles/mediaTokens';
import { CAPABILITY_SUBTITLE_PROFILES, PROBED_SUBTITLE_RULES } from '#jellyfin/profiles/subtitleProfiles';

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
    assert.deepEqual(fallbackProfile.SupportedCodecs.video, [JELLYFIN_VIDEO_CODEC.H264]);
    assert.deepEqual(fallbackProfile.SupportedCodecs.audio, [JELLYFIN_AUDIO_CODEC.AAC]);
  });

  it('freezes codec probe, subtitle, and atomic container registries', () => {
    assert.equal(Object.isFrozen(VIDEO_CODEC_PROBES), true);
    assert.equal(Object.isFrozen(AUDIO_CODEC_PROBES), true);
    assert.equal(Object.isFrozen(PROBED_SUBTITLE_RULES), true);
    assert.equal(Object.isFrozen(CAPABILITY_SUBTITLE_PROFILES), true);
    assert.equal(Object.isFrozen(JELLYFIN_SUBTITLE_METHOD), true);
    assert.equal(Object.isFrozen(JELLYFIN_MEDIA_CONTAINER), true);
    assert.equal(Object.isFrozen(DIRECT_PLAY_VIDEO_CONTAINERS), true);
    assert.equal(Object.isFrozen(AUDIO_DIRECT_CONTAINERS), true);
    assert.equal(Object.isFrozen(CAPABILITIES_VIDEO_CONTAINERS), true);
    assert.equal(Object.isFrozen(CAPABILITIES_AUDIO_CONTAINERS), true);
    assert.equal(VIDEO_CODEC_PROBES.every((entry) => Object.isFrozen(entry)), true);
    assert.equal(
      Object.values(JELLYFIN_MEDIA_CONTAINER).every((token) => !token.includes(',')),
      true,
    );
  });

  it('composes DirectPlay container strings from atomic container arrays', async () => {
    const profile = await probeBrowserDeviceProfile({
      mediaCapabilities: {
        async decodingInfo() {
          return { supported: true };
        },
      },
    });
    assert.equal(profile.DirectPlayProfiles[0]?.Container, DIRECT_PLAY_VIDEO_CONTAINERS.join(','));
    assert.equal(profile.DirectPlayProfiles[1]?.Container, JELLYFIN_MEDIA_CONTAINER.WEBM);
    assert.equal(profile.DirectPlayProfiles[2]?.Container, AUDIO_DIRECT_CONTAINERS.join(','));
  });
});
