import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  LIVE_IPTV_STREAMS,
  OPEN_REFERENCE_STREAMS,
  OPEN_REFERENCE_STREAM_CATALOG,
  buildSampleWebVtt,
} from '#mock/streamCatalog';

describe('streamCatalog', () => {
  it('should expose valid live IPTV channels, EPG entries, and reference streams', () => {
    assert.ok(DEFAULT_LIVE_CHANNELS.length >= 6);
    assert.equal(DEFAULT_EPG.length, DEFAULT_LIVE_CHANNELS.length);
    assert.equal(OPEN_REFERENCE_STREAMS.dash, OPEN_REFERENCE_STREAM_CATALOG.sintel.url);
    assert.equal(LIVE_IPTV_STREAMS.nhkWorld.format, 'hls');
    const ch102 = DEFAULT_LIVE_CHANNELS.find((ch) => ch.id === 'ch-102');
    assert.ok(ch102, 'ch-102 must exist in DEFAULT_LIVE_CHANNELS');
    assert.equal(ch102.streamFormat, 'hls');
    assert.ok(ch102.streamUrl?.startsWith('https://') && !ch102.streamUrl.includes('live.antenna-tv.com'));
  });

  it('should generate continuous full-runtime WebVTT accessibility captions', () => {
    const vtt = buildSampleWebVtt('Voyage', 'MP4', 500, 'Archival space expedition');
    assert.ok(vtt.startsWith('WEBVTT'));
    assert.ok(vtt.includes('00:08:00.000'));
    assert.ok(vtt.includes('Archival space expedition'));
  });
});
