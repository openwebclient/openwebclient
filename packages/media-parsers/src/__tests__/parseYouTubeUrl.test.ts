import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseYouTubeTimeParam, parseYouTubeUrl } from '#media-parsers/parseYouTubeUrl';

describe('parseYouTubeUrl & parseYouTubeTimeParam', () => {
  it('normalizes watch, youtu.be, shorts, live, embed, and music.youtube.com URLs into youtube-nocookie embeds', () => {
    const watch = parseYouTubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s&list=PL123', {
      autoplay: true,
      origin: 'https://openclient.example',
    });
    assert.equal(watch?.videoId, 'dQw4w9WgXcQ');
    assert.equal(watch?.startSec, 90);
    assert.equal(watch?.playlistId, 'PL123');
    assert.equal(watch?.isLive, false);
    assert.ok(watch?.embedUrl.startsWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?'));
    assert.ok(watch?.embedUrl.includes('autoplay=1'));
    assert.ok(watch?.embedUrl.includes('start=90'));
    assert.ok(watch?.embedUrl.includes('list=PL123'));
    assert.ok(watch?.embedUrl.includes('origin='));

    assert.equal(parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ?t=45')?.startSec, 45);
    assert.equal(parseYouTubeUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')?.isShort, true);
    assert.equal(parseYouTubeUrl('https://www.youtube.com/live/dQw4w9WgXcQ')?.isLive, true);
    assert.equal(parseYouTubeUrl('https://music.youtube.com/watch?v=dQw4w9WgXcQ')?.videoId, 'dQw4w9WgXcQ');
    assert.equal(parseYouTubeUrl('https://www.youtube.com/embed/dQw4w9WgXcQ')?.videoId, 'dQw4w9WgXcQ');
    assert.equal(parseYouTubeUrl('https://m.youtube.com/watch?v=dQw4w9WgXcQ')?.videoId, 'dQw4w9WgXcQ');
  });

  it('rejects non-YouTube hosts, unsafe schemes, and malformed IDs or time params', () => {
    assert.equal(parseYouTubeTimeParam('1h2m3s'), 3723);
    assert.equal(parseYouTubeTimeParam('invalid'), 0);
    assert.equal(parseYouTubeTimeParam(null), 0);
    assert.equal(parseYouTubeUrl('https://example.com/watch?v=dQw4w9WgXcQ'), null);
    assert.equal(parseYouTubeUrl('javascript:alert(1)'), null);
    assert.equal(parseYouTubeUrl('https://www.youtube.com/watch?v=short'), null);
  });
});
