import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createPlaybackSourceDescriptor,
  isPlaybackSourceDescriptor,
  TRACK_SWITCH_MODE,
  type PlaybackSessionNegotiatorPort,
  type TrackSwitchMode,
} from '../playback.ts';

describe('L0 PlaybackSourceDescriptor (#168, #382)', () => {
  it('builds a frozen PlaybackSourceDescriptor with audioTracks, switchMode, burnedIn, subtitles, and trickplay', () => {
    const switchMode: TrackSwitchMode = TRACK_SWITCH_MODE.SERVER_RENEGOTIATE;
    const descriptor = createPlaybackSourceDescriptor({
      url: 'https://cdn.example.invalid/streams/master.m3u8',
      protocol: 'hls',
      videoCodec: 'h264',
      audioCodec: 'aac',
      bitrateBps: 6_500_000,
      drmScheme: 'widevine',
      audioTracks: [
        { id: 'audio-1', language: 'jpn', label: 'Japanese', codec: 'aac', channels: 2, default: true, switchMode },
      ],
      subtitles: [
        { id: 'sub-2', language: 'en', label: 'English', format: 'ass', default: true, switchMode: TRACK_SWITCH_MODE.SIDECAR, burnedIn: false },
      ],
      trickplay: {
        width: 320,
        height: 180,
        intervalMs: 10_000,
        spriteUrls: ['https://cdn.example.invalid/sprites/0.jpg'],
      },
    });

    assert.equal(descriptor.container, 'hls');
    assert.equal(descriptor.drmScheme, 'widevine');
    assert.equal(descriptor.audioTracks.length, 1);
    assert.equal(descriptor.audioTracks[0]?.switchMode, TRACK_SWITCH_MODE.SERVER_RENEGOTIATE);
    assert.equal(Object.isFrozen(descriptor.audioTracks), true);
    assert.equal(Object.isFrozen(descriptor.audioTracks[0]), true);
    assert.equal(descriptor.subtitles.length, 1);
    assert.equal(descriptor.subtitles[0]?.switchMode, TRACK_SWITCH_MODE.SIDECAR);
    assert.equal(descriptor.subtitles[0]?.burnedIn, false);
    assert.equal(descriptor.trickplay?.spriteUrls.length, 1);
    assert.equal(Object.isFrozen(descriptor), true);
    assert.equal(isPlaybackSourceDescriptor(descriptor), true);
  });

  it('defaults audioTracks to frozen [] and validates PlaybackSessionNegotiatorPort and audioTrack items', async () => {
    const minimal = createPlaybackSourceDescriptor({ url: 'https://example.invalid/a.mp4', protocol: 'mp4' });
    assert.deepEqual(minimal.audioTracks, []);
    assert.equal(Object.isFrozen(minimal.audioTracks), true);

    const negotiator: PlaybackSessionNegotiatorPort = {
      resolveSession: async (req) => createPlaybackSourceDescriptor({
        url: `https://example.invalid/${req.itemId}.m3u8`,
        protocol: 'hls',
      }),
    };
    const resolved = await negotiator.resolveSession({ itemId: 'ep-1', audioTrackId: 'audio-1', subtitleTrackId: null, resumePositionSec: 42 });
    assert.equal(resolved.url, 'https://example.invalid/ep-1.m3u8');

    assert.throws(() => createPlaybackSourceDescriptor({ url: ' ', protocol: 'hls' }), /url/);
    assert.throws(() => createPlaybackSourceDescriptor({ url: 'https://example.invalid/a.mp4', protocol: '' }), /protocol/);
    assert.equal(isPlaybackSourceDescriptor(null), false);
    assert.equal(isPlaybackSourceDescriptor({ url: 'https://example.invalid/a.mp4', protocol: 'mp4' }), false);
    assert.equal(
      isPlaybackSourceDescriptor({
        url: 'https://example.invalid/a.mp4', protocol: 'mp4', container: 'mp4', drmScheme: 'none',
        audioTracks: [{ id: 'a1', language: 'en', label: 'EN', switchMode: 'bogus' }], subtitles: [], trickplay: null,
      }),
      false,
    );
  });
});
