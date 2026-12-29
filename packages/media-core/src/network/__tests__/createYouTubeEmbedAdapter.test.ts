import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createYouTubeEmbedAdapter } from '#src/network/createYouTubeEmbedAdapter';
import { parseYouTubeUrl } from '@openwebclient/media-parsers/youtube';

describe('createYouTubeEmbedAdapter', () => {
  it('mounts iframe src, sends YouTube IFrame postMessage commands, and tears down cleanly', () => {
    const messages: Array<{ msg: { func?: string }; origin: string }> = [];
    const iframe = {
      src: '',
      style: { display: 'none' },
      contentWindow: {
        postMessage(msg: string, origin: string) {
          messages.push({ msg: JSON.parse(msg), origin });
        },
      },
    };
    const descriptor = parseYouTubeUrl('https://youtu.be/dQw4w9WgXcQ');
    assert.ok(descriptor);

    const adapter = createYouTubeEmbedAdapter(iframe, descriptor);
    assert.equal(iframe.src, descriptor.embedUrl);
    assert.equal(iframe.style.display, 'block');

    adapter.play();
    adapter.pause();
    adapter.seekTo(42);
    adapter.mute();
    adapter.unMute();
    adapter.setPlaybackRate(1.5);

    assert.deepEqual(
      messages.map((m) => m.msg.func),
      ['playVideo', 'pauseVideo', 'seekTo', 'mute', 'unMute', 'setPlaybackRate'],
    );
    assert.equal(messages[0]?.origin, 'https://www.youtube-nocookie.com');

    adapter.destroy?.();
    assert.equal(iframe.src, 'about:blank');
    assert.equal(iframe.style.display, 'none');
  });
});
