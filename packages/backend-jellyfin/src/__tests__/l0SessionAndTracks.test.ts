import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TRACK_SWITCH_MODE } from '@openwebclient/data-types/backend';
import { buildJellyfinDeviceProfile } from '../capabilities.ts';
import { createJellyfinPlayback } from '../playback.ts';

describe('backend-jellyfin L0 PlaybackSessionNegotiatorPort & track span (#382)', () => {
  it('advertises external subrip and ssa subtitle profiles', () => {
    const profile = buildJellyfinDeviceProfile({ deviceName: 'TestTV' });
    const subs = Array.isArray(profile['SubtitleProfiles']) ? profile['SubtitleProfiles'] : [];
    const formats = subs.map((s) => (s && typeof s === 'object' ? Reflect.get(s, 'Format') : null));
    assert.ok(formats.includes('subrip'));
    assert.ok(formats.includes('ssa'));
    assert.ok(formats.includes('ass'));
  });

  it('defaults SubtitleStreamIndex to -1, maps StartTimeTicks, disambiguates labels, and detects server burn-in', async () => {
    const calls: Array<{ method: string; path: string; body?: unknown }> = [];
    const playback = createJellyfinPlayback({
      origin: 'https://jf.example.invalid',
      state: { userId: 'u1', accessToken: 'tok-1', currentUser: null },
      buildDeviceProfile: () => buildJellyfinDeviceProfile({ deviceName: 'TestTV' }),
      request: async <T>(method: string, path: string, opts?: { body?: unknown }): Promise<T> => {
        calls.push({ method, path, body: opts?.body });
        const resp = {
          PlaySessionId: 'ps-1',
          MediaSources: [{
            Id: 'ms-1',
            SupportsDirectPlay: false,
            SupportsDirectStream: false,
            TranscodingUrl: '/Videos/ep-1/master.m3u8?SubtitleMethod=Encode&SubtitleStreamIndex=4',
            MediaStreams: [
              { Type: 'Video', Index: 0, Codec: 'h264' },
              { Type: 'Audio', Index: 1, Language: 'jpn', DisplayTitle: 'Japanese Stereo', Codec: 'aac', Channels: 2, IsDefault: true },
              { Type: 'Audio', Index: 2, Language: 'eng', DisplayTitle: 'English 5.1', Codec: 'ac3', Channels: 6 },
              { Type: 'Subtitle', Index: 3, Language: 'eng', DisplayTitle: 'Signs', Codec: 'ass', IsDefault: true },
              { Type: 'Subtitle', Index: 4, Language: 'eng', DisplayTitle: 'PGS', Codec: 'pgssub' },
            ],
          }],
        };
        return resp as T;
      },
    });

    const source = await playback.resolveSession({
      itemId: 'ep-1',
      audioTrackId: 'audio-2',
      subtitleTrackId: null,
      resumePositionSec: 42,
    });
    const body = calls[0]?.body as Record<string, unknown>;
    assert.equal(body['AudioStreamIndex'], 2);
    assert.equal(body['SubtitleStreamIndex'], -1);
    assert.equal(body['StartTimeTicks'], 420_000_000);
    assert.equal(source.audioTracks.every((t) => t.switchMode === TRACK_SWITCH_MODE.SERVER_RENEGOTIATE), true);
    assert.equal(source.subtitles[0]?.switchMode, TRACK_SWITCH_MODE.SIDECAR);
    assert.equal(source.subtitles[1]?.switchMode, TRACK_SWITCH_MODE.SERVER_RENEGOTIATE);
    assert.equal(source.subtitles[1]?.burnedIn, true);
    assert.notEqual(source.subtitles[0]?.label, source.subtitles[1]?.label);

    const info = await playback.resolvePlaybackInfo('ep-1', { subtitleTrackId: null });
    assert.equal(info.assSubtitleUrl, null);
    assert.equal(info.subtitlesUrl, null);
    assert.equal(info.audioTrackDescriptors?.length, 2);
  });
});
