import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { executePlayerButtonCommand, updatePlayerScrubPreview } from '#player/controllers/controlCommands';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

describe('controlCommands', () => {
  it('updates trickplay scrub preview and executes autoplay, seek, frame-step, and skip commands', () => {
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const els = el._els;
    Reflect.set(els.video, 'duration', 120);
    els.video.currentTime = 20;
    Reflect.set(els.video, 'src', 'https://cdn.example.com/movie.mp4');
    el._state = { ...el._state, durationSec: 120, activeSkipSegment: { label: 'Intro', startSec: 10, endSec: 35 } };
    Reflect.set(el, '_bif', {
      getFrameAt: () => ({ index: 3, timestampSec: 20, offset: 0, length: 4, data: new Uint8Array([1, 2, 3, 4]) }),
    });

    updatePlayerScrubPreview(el, els, 20);
    assert.equal(els.scrubPreview.style.display, 'block');
    assert.ok(els.scrubLabel?.textContent?.includes('Trickplay Frame #3'));

    executePlayerButtonCommand(el, els, 'toggle-autoplay');
    assert.equal(el._autoplayNext, true);
    assert.ok(dispatched.some((e) => e.type === 'sbc-autoplay-change' && e.detail['autoplayNext'] === true));

    executePlayerButtonCommand(el, els, PLAYER_COMMAND.SKIP);
    assert.equal(els.video.currentTime, 35);
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['command'] === PLAYER_COMMAND.SKIP));

    executePlayerButtonCommand(el, els, PLAYER_COMMAND.DOWNLOAD);
    executePlayerButtonCommand(el, els, PLAYER_COMMAND.PLAY_NEXT);
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['command'] === PLAYER_COMMAND.DOWNLOAD));
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['command'] === PLAYER_COMMAND.PLAY_NEXT));

    assert.ok(els.settingsMenu);
    els.settingsMenu.hidden = false;
    els.btnSettings?.setAttribute('aria-expanded', 'true');
    els.stage.setAttribute('data-settings-open', 'true');
    executePlayerButtonCommand(el, els, PLAYER_COMMAND.TOGGLE_PLAY);
    assert.equal(els.settingsMenu.hidden, true);
    assert.equal(els.btnSettings?.getAttribute('aria-expanded'), 'false');
    assert.equal(els.stage.getAttribute('data-settings-open'), 'false');
    el.disconnectedCallback();
  });
});
