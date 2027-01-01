import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isPlaybackSourceDescriptor } from '@openwebclient/backend-contract/l0';
import {
  isStreamingFormat,
  selectPlaybackStrategy,
  STREAMING_FORMAT,
  STREAMING_FORMATS,
} from '#jellyfin/streaming/strategy';

describe('selectPlaybackStrategy', () => {
  it('should prefer DirectPlay, expose auth headers, tracks, ASS URL, and valid PlaybackSourceDescriptor', () => {
    const result = selectPlaybackStrategy({
      origin: 'https://jf.example.invalid/',
      itemId: 'ep-42',
      playSessionId: 'ps-42',
      accessToken: 'tok-dp',
      authHeader: 'MediaBrowser Client="Test", Token="tok-dp"',
      mediaSources: [
        { Id: 'src-tc', Container: 'ts', SupportsDirectPlay: false, TranscodingUrl: '/videos/ep-42/master.m3u8' },
        {
          Id: 'src-dp',
          Container: 'mkv',
          SupportsDirectPlay: true,
          MediaStreams: [
            { Type: 'Video', Codec: 'hevc', Index: 0 },
            { Type: 'Audio', Codec: 'flac', Language: 'jpn', DisplayTitle: 'Japanese FLAC', IsDefault: true, Index: 1 },
            { Type: 'Subtitle', Codec: 'ass', Language: 'eng', DisplayTitle: 'English ASS', IsDefault: true, Index: 2, DeliveryUrl: '/Videos/ep-42/src-dp/Subtitles/2/Stream.ass' },
          ],
        },
      ],
    });

    assert.equal(result.mediaSourceId, 'src-dp');
    assert.equal(result.playMethod, 'DirectPlay');
    assert.equal(result.format, 'direct');
    assert.equal(result.container, 'mkv');
    assert.equal(result.videoCodec, 'hevc');
    assert.equal(result.audioCodec, 'flac');
    assert.deepEqual(result.transcodeReasons, []);
    assert.equal(result.headers['Authorization'], 'MediaBrowser Client="Test", Token="tok-dp"');
    assert.equal(result.audioTracks[0]?.language, 'jpn');
    assert.equal(result.subtitleTracks[0]?.deliveryUrl, 'https://jf.example.invalid/Videos/ep-42/src-dp/Subtitles/2/Stream.ass?api_key=tok-dp');
    assert.equal(result.assSubtitleUrl, 'https://jf.example.invalid/Videos/ep-42/src-dp/Subtitles/2/Stream.ass?api_key=tok-dp');
    assert.equal(isPlaybackSourceDescriptor(result.sourceDescriptor), true);
    assert.equal(result.sourceDescriptor.protocol, 'mkv');
  });

  it('should fall back to HLS transcoding with TranscodeReasons when DirectPlay/DirectStream are unsupported', () => {
    const result = selectPlaybackStrategy({
      origin: 'https://jf.example.invalid',
      itemId: 'mov-9',
      playSessionId: 'ps-9',
      source: {
        Id: 'src-hls',
        Container: 'mkv',
        SupportsDirectPlay: false,
        SupportsDirectStream: false,
        TranscodeReasons: ['ContainerNotSupported'],
        TranscodingUrl: '/videos/mov-9/master.m3u8?TranscodeReasons=VideoCodecNotSupported',
        MediaStreams: [
          { Type: 'Video', Codec: 'av1', Index: 0 },
          { Type: 'Audio', Codec: 'truehd', Language: 'eng', Index: 1 },
        ],
      },
    });

    assert.equal(result.playMethod, 'Transcode');
    assert.equal(result.format, 'hls');
    assert.equal(result.streamUrl, 'https://jf.example.invalid/videos/mov-9/master.m3u8?TranscodeReasons=VideoCodecNotSupported');
    assert.deepEqual(result.transcodeReasons, ['ContainerNotSupported', 'VideoCodecNotSupported']);
    assert.equal(result.sourceDescriptor.protocol, 'hls');
  });

  it('exports frozen STREAMING_FORMAT enum and isStreamingFormat runtime guard', () => {
    assert.equal(Object.isFrozen(STREAMING_FORMAT), true);
    assert.equal(Object.isFrozen(STREAMING_FORMATS), true);
    assert.equal(isStreamingFormat(STREAMING_FORMAT.DIRECT), true);
    assert.equal(isStreamingFormat(STREAMING_FORMAT.HLS), true);
    assert.equal(isStreamingFormat('dash'), false);
    assert.equal(isStreamingFormat(null), false);
  });
});
