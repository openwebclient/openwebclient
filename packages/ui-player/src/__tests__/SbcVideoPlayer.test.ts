import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { MockElement, mountComponent } from '#test-harness';

function asMock(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

describe('SbcVideoPlayer', () => {
  it('mounts shadow DOM, bridges video timeupdate/ended events, and cleans up on disconnect', () => {
    const { el, root, dispatched } = mountComponent(SbcVideoPlayer, {
      props: {
        playerState: {
          status: 'playing',
          item: { id: 'ep-1', title: 'Episode 1' },
          positionSec: 10,
          durationSec: 100,
        },
      },
    });
    const video = el.getVideoElement();
    assert.ok(video instanceof MockElement);

    video.currentTime = 45;
    video.duration = 100;
    video.dispatchEvent({ type: 'timeupdate' });
    video.dispatchEvent({ type: 'ended' });

    assert.ok(dispatched.some((e) => e.type === 'sbc-player-timeupdate' && e.detail['positionSec'] === 45));
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-ended'));
    assert.ok(root.innerHTML.includes('<video'));

    el.disconnectedCallback();
  });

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
      assert.equal(scrubThumb.style['display'], 'none');
      assert.equal(scrubThumb.getAttribute('src'), null);
    } finally {
      player.disconnectedCallback();
    }
  });
});
