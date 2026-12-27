import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createPlayerHudController,
  syncFullscreenAttributes,
  togglePlayerFullscreen,
} from '@openwebclient/ui-player/controllers/playerHudController';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

describe('playerHudController', () => {
  it('syncs fullscreen attributes, toggles fullscreen, and manages toast/wakeHud timers', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const els = el._els;

    syncFullscreenAttributes(els, true);
    assert.equal(els.stage.getAttribute('data-fullscreen'), 'true');
    assert.equal(els.btnFs.getAttribute('aria-label'), 'Exit Fullscreen (F)');

    let reqFs = 0;
    Reflect.set(els.stage, 'requestFullscreen', async () => { reqFs += 1; });
    assert.equal(togglePlayerFullscreen(els), true);
    assert.equal(reqFs, 1);

    const hud = createPlayerHudController(el, els);
    hud.showToast('Muted');
    assert.equal(els.actionToast?.textContent, 'Muted');
    assert.equal(els.actionToast?.style.display, 'block');
    hud.wakeHud();
    assert.equal(els.stage.getAttribute('data-hud-hidden'), 'false');
    hud.destroy();
    el.disconnectedCallback();
  });
});
