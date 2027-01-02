import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/transport/http';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinPlayback } from '#jellyfin/playback';

describe('createJellyfinPlayback', () => {
  it('should resolve DirectPlay, DirectStream, Transcode, ASS assets, MediaSegments, and report progress/stop', async () => {
    const calls: Array<{ path: string }> = [];
    const state: JellyfinAdapterState = { accessToken: 'tok-pb', userId: 'u-1', currentUser: null };

    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      maxRetries: 0,
      fetchImpl: async (url, init) => {
        const parsed = new URL(url);
        const rawBody: unknown = init?.body ? JSON.parse(init.body) : undefined;
        calls.push({ path: parsed.pathname });

        if (parsed.pathname === '/MediaSegments/anime-ep-1') {
          return {
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => ({
              Items: [
                { Type: 'Intro', StartTicks: 900_000_000, EndTicks: 1_800_000_000 },
                { Type: 'Outro', StartTicks: 13_200_000_000, EndTicks: 14_100_000_000 },
              ],
            }),
          };
        }
        if (parsed.pathname.startsWith('/MediaSegments/')) {
          return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
        }
        if (parsed.pathname === '/Episode/ep-legacy/IntroTimestamps') {
          return {
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => ({ IntroStart: 42.4, IntroEnd: 131.6, CreditsStart: 1380, CreditsEnd: 1450 }),
          };
        }
        if (parsed.pathname === '/Items/anime-ep-1/PlaybackInfo') {
          return {
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => ({
              PlaySessionId: 'ps-anime-1',
              MediaSources: [
                {
                  Id: 'src-anime-1',
                  Container: 'mkv',
                  SupportsDirectPlay: true,
                  MediaStreams: [
                    { Type: 'Video', Codec: 'hevc', Index: 0 },
                    { Type: 'Audio', Codec: 'flac', Language: 'jpn', IsDefault: true, Index: 1 },
                    { Type: 'Subtitle', Codec: 'ass', Language: 'eng', IsDefault: true, Index: 2, DeliveryUrl: '/Videos/anime-ep-1/src-anime-1/Subtitles/2/Stream.ass' },
                    { Type: 'Attachment', Path: 'NotoSansJP.ttf', DeliveryUrl: '/Videos/anime-ep-1/src-anime-1/Attachments/3' },
                  ],
                },
              ],
            }),
          };
        }
        if (parsed.pathname === '/Items/ep-legacy/PlaybackInfo') {
          return {
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => ({
              PlaySessionId: 'ps-transcode-1',
              MediaSources: [
                {
                  Id: 'src-transcode-1',
                  Container: 'mkv',
                  SupportsDirectPlay: false,
                  SupportsDirectStream: false,
                  TranscodingUrl: '/videos/ep-legacy/master.m3u8?TranscodeReasons=VideoCodecNotSupported,AudioCodecNotSupported',
                  MediaStreams: [
                    { Type: 'Video', Codec: 'av1', Index: 0 },
                    { Type: 'Audio', Codec: 'truehd', Language: 'eng', Index: 1 },
                  ],
                },
              ],
            }),
          };
        }
        if (parsed.pathname.endsWith('/PlaybackInfo')) {
          const idx = rawBody && typeof rawBody === 'object' ? Reflect.get(rawBody, 'AudioStreamIndex') : undefined;
          if (idx === 2) {
            return {
              ok: true,
              status: 200,
              headers: { get: () => 'application/json' },
              json: async () => ({ PlaySessionId: 'ps-2', MediaSources: [{ Id: 'ms-2', SupportsDirectStream: true }] }),
            };
          }
          return {
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => ({ PlaySessionId: 'ps-3', MediaSources: [{ Id: 'ms-3', TranscodingUrl: '/videos/it-1/master.m3u8' }] }),
          };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({}),
        };
      },
    });

    const playback = createJellyfinPlayback({
      request,
      state,
      origin: 'https://jf.local',
      buildDeviceProfile: () => ({ Name: 'TestDevice' }),
    });

    const anime = await playback.resolvePlaybackInfo('anime-ep-1');
    assert.equal(anime.playMethod, 'DirectPlay');
    assert.equal(anime['container'], 'mkv');
    assert.equal(anime['videoCodec'], 'hevc');
    assert.equal(anime['audioCodec'], 'flac');
    assert.equal(anime['assSubtitleUrl'], null);
    assert.equal(anime['subtitlesUrl'], null);
    assert.deepEqual(anime['fontAttachmentUrls'], ['https://jf.local/Videos/anime-ep-1/src-anime-1/Attachments/3?api_key=tok-pb']);

    const animeWithSub = await playback.resolvePlaybackInfo('anime-ep-1', { subtitleStreamIndex: 2 });
    assert.equal(animeWithSub['assSubtitleUrl'], 'https://jf.local/Videos/anime-ep-1/src-anime-1/Subtitles/2/Stream.ass?api_key=tok-pb');
    assert.deepEqual(anime.skipSegments, [
      { label: 'Skip Intro', startSec: 90, endSec: 180 },
      { label: 'Skip Credits', startSec: 1320, endSec: 1410 },
    ]);

    const legacy = await playback.resolvePlaybackInfo('ep-legacy');
    assert.equal(legacy.playMethod, 'Transcode');
    assert.equal(legacy.format, 'hls');
    assert.deepEqual(legacy['transcodeReasons'], ['VideoCodecNotSupported', 'AudioCodecNotSupported']);
    assert.equal(legacy['assSubtitleUrl'], null);
    assert.deepEqual(legacy.skipSegments, [
      { label: 'Skip Intro', startSec: 42, endSec: 132 },
      { label: 'Skip Credits', startSec: 1380, endSec: 1450 },
    ]);

    const ds = await playback.resolvePlaybackInfo('it-1', { audioStreamIndex: 2 });
    assert.equal(ds.playMethod, 'DirectStream');
    assert.ok(ds.streamUrl.includes('api_key=tok-pb'));

    const strat = await playback.selectPlaybackStrategy('anime-ep-1');
    assert.equal(strat.playMethod, 'DirectPlay');
    assert.equal(strat.sourceDescriptor.protocol, 'mkv');
    assert.equal((await playback.fetchMediaSegments('anime-ep-1'))[0]?.type, 'intro');
    assert.equal((await playback.fetchTrickplayInfo('anime-ep-1')).available, false);

    await playback.reportPlaybackStart({ itemId: 'it-1', positionSec: 0, playSessionId: 'ps-1', playMethod: 'DirectStream' });
    await playback.reportPlaybackProgress({ itemId: 'it-1', positionSec: 42, state: 'paused', playSessionId: 'ps-1' });
    await playback.stopPlayback({ itemId: 'it-1', positionSec: 42, playSessionId: 'ps-1' });
    assert.ok(calls.some((c) => c.path === '/Sessions/Playing'));
    assert.ok(calls.some((c) => c.path === '/Sessions/Playing/Progress'));
    assert.ok(calls.some((c) => c.path === '/Sessions/Playing/Stopped'));
  });

  it('should preserve authenticated WebVTT subtitlesUrl and track descriptors for non-ASS MKV text tracks', async () => {
    const state: JellyfinAdapterState = { accessToken: 'tok-mkv', userId: 'u-1', currentUser: null };
    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      maxRetries: 0,
      fetchImpl: async (url) => {
        const parsed = new URL(url);
        if (parsed.pathname === '/Items/mkv-srt/PlaybackInfo') {
          return {
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => ({
              PlaySessionId: 'ps-mkv',
              MediaSources: [
                {
                  Id: 'src-mkv',
                  Container: 'mkv',
                  SupportsDirectPlay: true,
                  MediaStreams: [
                    { Type: 'Video', Codec: 'h264', Index: 0 },
                    { Type: 'Audio', Codec: 'aac', Language: 'eng', IsDefault: true, Index: 1 },
                    { Type: 'Subtitle', Codec: 'pgssub', Language: 'jpn', IsDefault: true, Index: 2 },
                    { Type: 'Subtitle', Codec: 'srt', Language: 'eng', IsDefault: false, Index: 3 },
                  ],
                },
              ],
            }),
          };
        }
        return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
      },
    });

    const playback = createJellyfinPlayback({
      request,
      state,
      origin: 'https://jf.local',
      buildDeviceProfile: () => ({ Name: 'TestDevice' }),
    });

    const info = await playback.resolvePlaybackInfo('mkv-srt', { subtitleStreamIndex: 3 });
    assert.equal(info.assSubtitleUrl, null);
    assert.equal(info.subtitlesUrl, 'https://jf.local/Videos/mkv-srt/src-mkv/Subtitles/3/0/Stream.vtt?api_key=tok-mkv');
    assert.deepEqual(info.subtitleTracks, ['off', 'jpn', 'eng']);
    assert.equal(info.subtitleTrackDescriptors?.length, 2);
  });
});
