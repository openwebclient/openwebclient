import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  extractDirectPlayDiagnostics,
  extractJellyfinSubtitleAssets,
} from '#jellyfin/playbackMetadata';

describe('playbackMetadata helpers', () => {
  it('should extract DirectPlay diagnostics and transcode reasons from MediaSources and streams', () => {
    const dp = extractDirectPlayDiagnostics(
      { Container: 'mkv', SupportsDirectPlay: true },
      [
        { Type: 'Video', Codec: 'hevc', Index: 0 },
        { Type: 'Audio', Codec: 'flac', IsDefault: true, Index: 1 },
      ],
    );
    assert.equal(dp.playMethod, 'DirectPlay');
    assert.deepEqual(dp.transcodeReasons, []);
    assert.equal(dp.container, 'mkv');
    assert.equal(dp.videoCodec, 'hevc');
    assert.equal(dp.audioCodec, 'flac');

    const tc = extractDirectPlayDiagnostics(
      {
        Container: 'mkv',
        SupportsDirectPlay: false,
        SupportsDirectStream: false,
        TranscodeReasons: ['ContainerNotSupported'],
        TranscodingUrl: '/videos/1/master.m3u8?TranscodeReasons=VideoCodecNotSupported,AudioCodecNotSupported',
      },
      [{ Type: 'Video', Codec: 'av1' }, { Type: 'Audio', Codec: 'truehd' }],
    );
    assert.equal(tc.playMethod, 'Transcode');
    assert.deepEqual(tc.transcodeReasons, ['ContainerNotSupported', 'VideoCodecNotSupported', 'AudioCodecNotSupported']);
  });

  it('should extract ASS/SSA subtitle URLs and font attachment URLs with origin normalization', () => {
    const assets = extractJellyfinSubtitleAssets(
      'https://jf.local',
      'ep-1',
      'src-1',
      [
        { Type: 'Subtitle', Codec: 'srt', Index: 1, IsDefault: false },
        { Type: 'Subtitle', Codec: 'ass', Index: 2, IsDefault: true },
        { Type: 'Attachment', Path: 'Font.ttf', DeliveryUrl: '/Videos/ep-1/src-1/Attachments/3' },
      ],
    );
    assert.equal(assets.assSubtitleUrl, 'https://jf.local/Videos/ep-1/src-1/Subtitles/2/Stream.ass');
    assert.deepEqual(assets.fontAttachmentUrls, ['https://jf.local/Videos/ep-1/src-1/Attachments/3']);
  });
});
