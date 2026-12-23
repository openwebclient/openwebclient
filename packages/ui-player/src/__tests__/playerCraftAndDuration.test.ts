import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcVideoPlayer } from '../../../../dist-lib/index.js';
import { MockElement, mountComponent } from '../../../../tests/helpers/domTestHarness.ts';

function asMock(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

describe('SbcVideoPlayer craft: empty state, frame-step, duration lock, autoplay toggle, available tracks', () => {
  it('should disable scrubber and transport buttons when idle and enable in-HUD frame-step when loaded', () => {
    const mounted = mountComponent(SbcVideoPlayer);
    const player = mounted.el;
    try {
      const root = mounted.root;
      const scrubber = asMock(root.querySelector('#scrubber'));
      const frameFwd = asMock(root.querySelector('#btn-frame-fwd'));
      const autoplayBtn = asMock(root.querySelector('#btn-autoplay'));

      assert.equal(scrubber.disabled, true);
      assert.equal(scrubber.getAttribute('aria-disabled'), 'true');
      assert.equal(frameFwd.disabled, true);
      assert.equal(autoplayBtn.getAttribute('aria-pressed'), 'false');

      const video = asMock(root.querySelector('#video'));
      video.duration = 20;
      video.currentTime = 5;
      video.paused = false;
      video.pause = () => { video.paused = true; };
      video.dispatchEvent({ type: 'loadedmetadata' });

      assert.equal(scrubber.disabled, false);
      assert.equal(frameFwd.disabled, false);
      assert.equal(player.playerState.durationSec, 20);

      player.playerState = { durationSec: 1200, positionSec: 5, status: 'playing' };
      assert.equal(player.playerState.durationSec, 20);
      assert.equal(asMock(root.querySelector('#time-duration')).textContent, '00:20');

      frameFwd.click();
      assert.equal(video.paused, true);
      assert.ok(Math.abs(player.playerState.positionSec - (5 + 1 / 24)) < 0.001);

      autoplayBtn.click();
      assert.equal(player.autoplayNext, true);
      assert.equal(autoplayBtn.getAttribute('aria-pressed'), 'true');

      const selAudio = asMock(root.querySelector('#sel-audio'));
      const selSub = asMock(root.querySelector('#sel-sub'));
      assert.equal(selAudio.disabled, true);
      assert.equal(selSub.disabled, true);

      const scrubThumb = asMock(root.querySelector('#scrub-thumb'));
      assert.notEqual(scrubThumb.getAttribute('hidden'), null);
      assert.equal(scrubThumb.getAttribute('src'), null);
      assert.equal(scrubThumb.getAttribute('style'), 'display:none');

      scrubThumb.hidden = false;
      scrubThumb.setAttribute('src', 'blob:fake-bif-frame');
      player.stop();
      assert.equal(scrubThumb.hidden, true);
      assert.equal(scrubThumb.style.display, 'none');
      assert.equal(scrubThumb.getAttribute('src'), null);
    } finally {
      player.disconnectedCallback();
    }
  });
});
