import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canPlayAmbientPreview, detectRuntimeAmbientPreviewGate, teardownAmbientVideo } from '../ambientPreviewGate.ts';

describe('ambientPreviewGate', () => {
  it('blocks ambient previews on reducedMotion, lowMemoryMode, saveData, low RAM, or smart-tv', () => {
    assert.equal(canPlayAmbientPreview({}), true);
    assert.equal(canPlayAmbientPreview({ reducedMotion: true }), false);
    assert.equal(canPlayAmbientPreview({ lowMemoryMode: true }), false);
    assert.equal(canPlayAmbientPreview({ saveData: true }), false);
    assert.equal(canPlayAmbientPreview({ maxMemoryMb: 512 }), false);
    assert.equal(canPlayAmbientPreview({ maxMemoryMb: 2048 }), true);
    assert.equal(canPlayAmbientPreview({ clientClass: 'smart-tv' }), false);
    assert.equal(canPlayAmbientPreview({ clientClass: 'smart-tv', lowMemoryMode: false }), true);
  });

  it('merges runtime overrides into detectRuntimeAmbientPreviewGate', () => {
    const res = detectRuntimeAmbientPreviewGate({
      reducedMotion: true,
      saveData: false,
      lowMemoryMode: false,
      clientClass: 'browser',
      targetId: 'desktop-web',
      maxMemoryMb: 4096,
    });
    assert.deepEqual(res, {
      reducedMotion: true,
      saveData: false,
      lowMemoryMode: false,
      clientClass: 'browser',
      targetId: 'desktop-web',
      maxMemoryMb: 4096,
    });
  });

  it('deterministically tears down video elements via teardownAmbientVideo', () => {
    assert.equal(teardownAmbientVideo(null), 0);
    let paused = false;
    let loaded = false;
    let removed = false;
    const removedAttrs: string[] = [];
    const video = {
      src: 'https://example.invalid/clip.mp4',
      pause: () => { paused = true; },
      removeAttribute: (a: string) => { removedAttrs.push(a); },
      load: () => { loaded = true; },
      remove: () => { removed = true; },
    };
    const count = teardownAmbientVideo({ querySelectorAll: () => [video] });
    assert.equal(count, 1);
    assert.equal(paused, true);
    assert.equal(loaded, true);
    assert.equal(removed, true);
    assert.equal(video.src, '');
    assert.deepEqual(removedAttrs, ['src']);
  });
});
