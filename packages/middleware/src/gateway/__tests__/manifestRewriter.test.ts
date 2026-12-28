import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isDashContentType,
  isHlsContentType,
  rewriteDashMpd,
  rewriteHlsManifest,
} from '../manifestRewriter.ts';

describe('middleware/gateway/manifestRewriter', () => {
  const ctx = {
    gatewayBaseUrl: 'https://bridge.example.invalid',
    upstreamUrl: 'http://127.0.0.1:8096/Videos/item-9/master.m3u8?api_key=demo',
    targetOrigin: 'http://127.0.0.1:8096',
  };

  it('detects HLS and DASH media types accurately', () => {
    assert.equal(isHlsContentType('application/vnd.apple.mpegurl', '/stream'), true);
    assert.equal(isHlsContentType(undefined, '/Videos/1/live.m3u8'), true);
    assert.equal(isDashContentType('application/dash+xml', '/manifest'), true);
    assert.equal(isDashContentType(undefined, '/Videos/1/live.mpd'), true);
    assert.equal(isHlsContentType('video/mp4', '/Videos/1/stream.mp4'), false);
  });

  it('rewrites HLS key/map/variant/segment URIs onto the gateway prefix', () => {
    const input = [
      '#EXTM3U',
      '#EXT-X-VERSION:7',
      '#EXT-X-KEY:METHOD=AES-128,URI="/Keys/k1.bin"',
      '#EXT-X-MAP:URI="init.mp4"',
      '#EXT-X-STREAM-INF:BANDWIDTH=2400000',
      'hls1/main.m3u8?MediaSourceId=ms1',
      '#EXTINF:4.0,',
      'http://127.0.0.1:8096/Videos/item-9/seg-001.ts',
      '#EXTINF:4.0,',
      'https://cdn.external.invalid/other.ts',
    ].join('\n');

    const out = rewriteHlsManifest(input, ctx);
    const enc = encodeURIComponent('http://127.0.0.1:8096');
    assert.ok(out.includes(`URI="https://bridge.example.invalid/proxy/t/${enc}/Keys/k1.bin"`));
    assert.ok(out.includes(`URI="https://bridge.example.invalid/proxy/t/${enc}/Videos/item-9/init.mp4"`));
    assert.ok(out.includes(`https://bridge.example.invalid/proxy/t/${enc}/Videos/item-9/hls1/main.m3u8?MediaSourceId=ms1`));
    assert.ok(out.includes(`https://bridge.example.invalid/proxy/t/${enc}/Videos/item-9/seg-001.ts`));
    assert.ok(out.includes('https://cdn.external.invalid/other.ts'));
  });

  it('rewrites DASH BaseURL and SegmentTemplate attributes while preserving template markers', () => {
    const mpd = [
      '<?xml version="1.0"?>',
      '<MPD>',
      '  <BaseURL>http://127.0.0.1:8096/Videos/item-9/</BaseURL>',
      '  <SegmentTemplate initialization="init-$RepresentationID$.mp4" media="chunk-$Number$.m4s" />',
      '</MPD>',
    ].join('\n');

    const out = rewriteDashMpd(mpd, {
      ...ctx,
      upstreamUrl: 'http://127.0.0.1:8096/Videos/item-9/live.mpd',
    });
    const enc = encodeURIComponent('http://127.0.0.1:8096');
    assert.ok(out.includes(`<BaseURL>https://bridge.example.invalid/proxy/t/${enc}/Videos/item-9/</BaseURL>`));
    assert.ok(out.includes(`initialization="https://bridge.example.invalid/proxy/t/${enc}/Videos/item-9/init-$RepresentationID$.mp4"`));
    assert.ok(out.includes(`media="https://bridge.example.invalid/proxy/t/${enc}/Videos/item-9/chunk-$Number$.m4s"`));
  });
});
