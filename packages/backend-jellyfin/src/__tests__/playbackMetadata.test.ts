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
    assert.equal(assets.subtitlesUrl, null);
    assert.deepEqual(assets.fontAttachmentUrls, ['https://jf.local/Videos/ep-1/src-1/Attachments/3']);
  });

  it('should append api_key, skip image-only subtitles, and extract Stream.vtt for non-ASS text tracks', () => {
    const assWithToken = extractJellyfinSubtitleAssets(
      'https://jf.local',
      'ep-2',
      'src-2',
      [
        { Type: 'Subtitle', Codec: 'ass', Index: 1, IsDefault: true, DeliveryUrl: '/Videos/ep-2/src-2/Subtitles/1/Stream.ass' },
        { Type: 'Attachment', Path: 'Font.ttf', DeliveryUrl: '/Videos/ep-2/src-2/Attachments/4' },
      ],
      undefined,
      'tok-sub',
    );
    assert.equal(assWithToken.assSubtitleUrl, 'https://jf.local/Videos/ep-2/src-2/Subtitles/1/Stream.ass?api_key=tok-sub');
    assert.equal(assWithToken.subtitlesUrl, null);
    assert.deepEqual(assWithToken.fontAttachmentUrls, ['https://jf.local/Videos/ep-2/src-2/Attachments/4?api_key=tok-sub']);

    const srtAfterPgs = extractJellyfinSubtitleAssets(
      'https://jf.local',
      'ep-3',
      'src-3',
      [
        { Type: 'Subtitle', Codec: 'pgssub', Index: 1, IsDefault: true },
        { Type: 'Subtitle', Codec: 'subrip', Index: 2, IsDefault: false },
      ],
      undefined,
      'tok-vtt',
    );
    assert.equal(srtAfterPgs.assSubtitleUrl, null);
    assert.equal(
      srtAfterPgs.subtitlesUrl,
      'https://jf.local/Videos/ep-3/src-3/Subtitles/2/0/Stream.vtt?api_key=tok-vtt',
    );
    assert.equal(srtAfterPgs.requiresServerBurnIn, false);
    assert.deepEqual(srtAfterPgs.fallbackUrls, [
      'https://jf.local/Videos/ep-3/src-3/Subtitles/2/0/Stream.vtt?api_key=tok-vtt',
      'https://jf.local/Videos/ep-3/src-3/Subtitles/2/Stream.srt?api_key=tok-vtt',
    ]);

    const pgsSelected = extractJellyfinSubtitleAssets(
      'https://jf.local',
      'ep-3',
      'src-3',
      [{ Type: 'Subtitle', Codec: 'pgssub', Index: 1, IsDefault: true }],
      1,
      'tok-vtt',
    );
    assert.equal(pgsSelected.requiresServerBurnIn, true);
    assert.deepEqual(pgsSelected.fallbackUrls, []);
  });
});
