import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bindPlayerKeyboardAndHud } from '@openwebclient/ui-player/controllers/playerKeyboardController';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { MockElement, mountComponent } from '#test-harness';

describe('playerKeyboardController', () => {
  it('routes stage keydown shortcuts and arrow keys and cleans up listeners on unbind', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    el._unbindControls?.();
    el._unbindControls = null;
    assert.ok(el._els);
    const els = el._els;
    const stageNode: unknown = els.stage;
    assert.ok(stageNode instanceof MockElement);
    Reflect.set(els.video, 'src', 'https://cdn.example.com/movie.mp4');
    Reflect.set(els.video, 'duration', 120);
    els.video.currentTime = 30;
    el._state = { ...el._state, durationSec: 120 };

    const unbind = bindPlayerKeyboardAndHud(el, els);
    stageNode.dispatchEvent({ type: 'keydown', key: 'ArrowRight' });
    assert.equal(els.video.currentTime, 40);

    stageNode.dispatchEvent({ type: 'keydown', key: 'ArrowDown' });
    assert.equal(Reflect.get(els.video, 'muted'), false);
    unbind();
    stageNode.dispatchEvent({ type: 'keydown', key: 'ArrowRight' });
    assert.equal(els.video.currentTime, 40);
    el.disconnectedCallback();
  });
});
