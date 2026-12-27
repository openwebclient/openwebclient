import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SUPPORTED_VLC_PROTOCOLS } from '#src/network/protocolHelpers';
import { resolveNetworkStream } from '#src/network/resolveNetworkStream';

describe('resolveNetworkStream', () => {
  it('classifies HTTP(S) HLS, DASH, Smooth Streaming, progressive files, and Icecast/SHOUTcast links', () => {
    const hls = resolveNetworkStream('https://cdn.example.com/live/master.m3u8');
    assert.equal(hls.strategy, 'shaka-adaptive');
    assert.equal(hls.format, 'hls');
    assert.equal(hls.isLive, true);

    const dash = resolveNetworkStream('https://cdn.example.com/movie/manifest.mpd');
    assert.equal(dash.strategy, 'shaka-adaptive');
    assert.equal(dash.format, 'dash');

    const smooth = resolveNetworkStream('https://cdn.example.com/video.ism/Manifest');
    assert.equal(smooth.strategy, 'shaka-adaptive');
    assert.equal(smooth.format, 'smooth');

    const mp4 = resolveNetworkStream('https://cdn.example.com/media/solaris.mkv');
    assert.equal(mp4.strategy, 'native-html5');
    assert.equal(mp4.format, 'direct');

    const icy = resolveNetworkStream('icy://radio.example.com:8000/stream');
    assert.equal(icy.strategy, 'native-html5');
    assert.equal(icy.playableUrl, 'http://radio.example.com:8000/stream');
    assert.equal(icy.isLive, true);

    const localBlob = resolveNetworkStream('blob:https://openclient.local/clip-123');
    assert.equal(localBlob.strategy, 'native-html5');
    assert.equal(localBlob.protocol, 'blob');
    assert.equal(localBlob.requiresGateway, false);

    const ytNoGw = resolveNetworkStream('https://youtu.be/dQw4w9WgXcQ');
    assert.equal(ytNoGw.strategy, 'remux-gateway');
    assert.equal(ytNoGw.requiresGateway, true);
    assert.equal(ytNoGw.playableUrl, null);
    assert.ok(ytNoGw.gatewayGuidance?.includes('iframe embeds are disabled'));

    const ytWithGw = resolveNetworkStream('https://youtu.be/dQw4w9WgXcQ', {
      streamGatewayUrl: 'http://localhost:8097/stream?url={url}',
    });
    assert.equal(ytWithGw.strategy, 'remux-gateway');
    assert.equal(ytWithGw.requiresGateway, false);
    assert.ok(ytWithGw.playableUrl?.includes('youtube.com'));
  });

  it('accepts every VLC native transport protocol and rewrites through streamGatewayUrl when configured', () => {
    const nativeVlcSamples = [
      'rtsp://cam.local:554/stream1',
      'rtsps://cam.local:322/secure',
      'rtmp://ingest.example.com/live/key',
      'rtmps://ingest.example.com/live/key',
      'srt://broadcast.example.com:9000?mode=caller',
      'rtp://239.0.0.1:5004',
      'udp://@239.0.0.1:1234',
      'mms://legacy.example.com/feed',
      'smb://nas.local/Movies/Solaris.mkv',
      'sftp://nas.local/media/clip.mp4',
      'ftp://files.example.com/clip.mp4',
      'nfs://nas.local/export/media/clip.mp4',
    ];

    assert.ok(SUPPORTED_VLC_PROTOCOLS.size >= 20);

    for (const url of nativeVlcSamples) {
      const noGateway = resolveNetworkStream(url);
      assert.equal(noGateway.strategy, 'remux-gateway');
      assert.equal(noGateway.requiresGateway, true);
      assert.equal(noGateway.playableUrl, null);
      assert.ok(noGateway.gatewayGuidance?.includes('streamGatewayUrl'));
      assert.ok(noGateway.vlcFallbackUrl.startsWith('vlc://'));

      const withTemplate = resolveNetworkStream(url, {
        streamGatewayUrl: 'https://gateway.local/hls/{url}/index.m3u8',
      });
      assert.equal(withTemplate.requiresGateway, false);
      assert.equal(withTemplate.format, 'hls');
      assert.ok(withTemplate.playableUrl?.includes(encodeURIComponent(url)));

      const withQuery = resolveNetworkStream(url, {
        streamGatewayUrl: 'https://gateway.local/remux',
      });
      assert.equal(withQuery.playableUrl, `https://gateway.local/remux?source=${encodeURIComponent(url)}`);
    }
  });

  it('rejects empty, unknown, and unsafe URL schemes', () => {
    assert.throws(() => resolveNetworkStream(''), TypeError);
    assert.throws(() => resolveNetworkStream('javascript:alert(1)'), TypeError);
    assert.throws(() => resolveNetworkStream('data:text/html,<h1>x</h1>'), TypeError);
    assert.throws(() => resolveNetworkStream('gopher://old.example.com'), TypeError);
  });
});
