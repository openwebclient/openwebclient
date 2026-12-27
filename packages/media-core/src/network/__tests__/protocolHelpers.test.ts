import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  GATEWAY_ONLY_PROTOCOLS,
  LIVE_HINT_PROTOCOLS,
  SUPPORTED_VLC_PROTOCOLS,
  buildGatewayPlaybackUrl,
  detectHttpFormat,
  extractScheme,
  resolveSupportedVlcProtocol,
} from '#src/network/protocolHelpers';

describe('network/protocolHelpers', () => {
  it('classifies VLC schemes, gateway URLs, and HTTP manifest formats', () => {
    assert.ok(SUPPORTED_VLC_PROTOCOLS.size >= 20);
    assert.ok(GATEWAY_ONLY_PROTOCOLS.has('rtsp'));
    assert.ok(LIVE_HINT_PROTOCOLS.has('icy'));
    assert.equal(resolveSupportedVlcProtocol('srt'), 'srt');
    assert.equal(resolveSupportedVlcProtocol('javascript'), null);

    assert.equal(extractScheme('blob:https://openclient.local/123'), 'blob');
    assert.equal(extractScheme('RTSP://cam.local/live'), 'rtsp');
    assert.equal(
      buildGatewayPlaybackUrl('https://gw.local/hls/{url}/index.m3u8', 'rtsp://a'),
      'https://gw.local/hls/rtsp%3A%2F%2Fa/index.m3u8',
    );
    assert.equal(
      buildGatewayPlaybackUrl('https://gw.local/remux', 'rtsp://a'),
      'https://gw.local/remux?source=rtsp%3A%2F%2Fa',
    );

    assert.deepEqual(detectHttpFormat('https://cdn/live.m3u8'), { format: 'hls', adaptive: true });
    assert.deepEqual(detectHttpFormat('https://cdn/vod.mpd?t=1'), { format: 'dash', adaptive: true });
    assert.deepEqual(detectHttpFormat('https://cdn/v.ism/Manifest'), { format: 'smooth', adaptive: true });
    assert.deepEqual(detectHttpFormat('https://cdn/movie.mp4'), { format: 'direct', adaptive: false });
  });
});
