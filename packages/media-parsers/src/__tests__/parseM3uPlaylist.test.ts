import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseM3uPlaylist } from '#media-parsers/parseM3uPlaylist';

describe('parseM3uPlaylist', () => {
  it('parses #EXTM3U IPTV playlists, preserves group/logo metadata, and filters unsafe or non-HTTPS streams', () => {
    const m3u = [
      '#EXTM3U',
      '#EXTINF:-1 tvg-id="nhk" tvg-logo="https://img/nhk.png" group-title="Japan",NHK World-Japan',
      'https://media-tyo.hls.nhkworld.jp/hls/wp/live/master.m3u8',
      '#EXTINF:-1 group-title="Bad",Unsafe',
      'javascript:alert(1)',
      '#EXTINF:-1 group-title="Bad2",Data URI',
      'data:text/plain,evil',
      '#EXTINF:-1 group-title="Legacy",HTTP Feed',
      'http://legacy.example.com/live.m3u8',
    ].join('\n');

    const httpsOnly = parseM3uPlaylist(m3u, { httpsOnly: true });
    assert.equal(httpsOnly.length, 1);
    assert.equal(httpsOnly[0]?.id, 'nhk');
    assert.equal(httpsOnly[0]?.title, 'NHK World-Japan');
    assert.equal(httpsOnly[0]?.group, 'Japan');
    assert.equal(httpsOnly[0]?.logoUrl, 'https://img/nhk.png');

    const allHttp = parseM3uPlaylist(m3u, { httpsOnly: false });
    assert.equal(allHttp.length, 2);
  });

  it('caps channels via maxChannels, falls back to tvg-name, and handles empty input', () => {
    assert.deepEqual(parseM3uPlaylist('   '), []);
    const m3u = [
      '#EXTM3U',
      '#EXTINF:-1 tvg-name="Fallback Name"',
      'https://example.com/1.m3u8',
      'https://example.com/2.m3u8',
    ].join('\n');
    const capped = parseM3uPlaylist(m3u, { maxChannels: 1 });
    assert.equal(capped.length, 1);
    assert.equal(capped[0]?.title, 'Fallback Name');
    assert.equal(capped[0]?.id, 'iptv-1');
  });
});
