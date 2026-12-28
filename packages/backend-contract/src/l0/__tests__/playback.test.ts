import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPlaybackSourceDescriptor, isPlaybackSourceDescriptor } from '../playback.ts';

describe('L0 PlaybackSourceDescriptor (#168)', () => {
  it('builds a frozen PlaybackSourceDescriptor with defaults and nested subtitles/trickplay', () => {
    const descriptor = createPlaybackSourceDescriptor({
      url: 'https://cdn.example.invalid/streams/master.m3u8',
      protocol: 'hls',
      videoCodec: 'h264',
      audioCodec: 'aac',
      bitrateBps: 6_500_000,
      drmScheme: 'widevine',
      subtitles: [{ id: 'sub-en', language: 'en', label: 'English', format: 'vtt', default: true }],
      trickplay: {
        width: 320,
        height: 180,
        intervalMs: 10_000,
        spriteUrls: ['https://cdn.example.invalid/sprites/0.jpg'],
      },
    });

    assert.equal(descriptor.container, 'hls');
    assert.equal(descriptor.drmScheme, 'widevine');
    assert.equal(descriptor.subtitles.length, 1);
    assert.equal(descriptor.trickplay?.spriteUrls.length, 1);
    assert.equal(Object.isFrozen(descriptor), true);
    assert.equal(isPlaybackSourceDescriptor(descriptor), true);
  });

  it('rejects empty url or protocol and invalid structural values', () => {
    assert.throws(() => createPlaybackSourceDescriptor({ url: ' ', protocol: 'hls' }), /url/);
    assert.throws(() => createPlaybackSourceDescriptor({ url: 'https://example.invalid/a.mp4', protocol: '' }), /protocol/);
    assert.equal(isPlaybackSourceDescriptor(null), false);
    assert.equal(isPlaybackSourceDescriptor({ url: 'https://example.invalid/a.mp4', protocol: 'mp4' }), false);
  });
});
