import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcTrailerPreview } from '../SbcTrailerPreview.ts';
import { mountComponent } from '#test-harness';

describe('SbcTrailerPreview', () => {
  it('starts, mutes/unmutes, and stops muted trailer previews cleanly', () => {
    const { el, root, dispatched } = mountComponent(SbcTrailerPreview, {
      props: {
        item: {
          itemId: 'm-9',
          title: 'Cyber Drift',
          posterUrl: 'https://cdn.example/poster.jpg',
          trailerUrl: 'https://cdn.example/trailer.mp4',
        },
      },
    });

    assert.ok(root.innerHTML.includes('<img'));
    root.querySelector('#btn-toggle')?.click();
    assert.ok(root.innerHTML.includes('<video id="preview-video"'));
    assert.deepEqual(dispatched[0], { type: 'sbc-trailer-preview', detail: { action: 'start', itemId: 'm-9', muted: true } });

    root.querySelector('#btn-mute')?.click();
    assert.deepEqual(dispatched[1], { type: 'sbc-trailer-preview', detail: { action: 'mute-toggle', itemId: 'm-9', muted: false } });

    root.querySelector('#btn-toggle')?.click();
    assert.deepEqual(dispatched[2], { type: 'sbc-trailer-preview', detail: { action: 'stop', itemId: 'm-9' } });
    el.disconnectedCallback();
  });
});
