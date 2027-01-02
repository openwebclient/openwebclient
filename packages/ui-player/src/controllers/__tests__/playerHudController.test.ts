import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createPlayerHudController,
  syncFullscreenAttributes,
  togglePlayerFullscreen,
} from '#player/controllers/playerHudController';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { MockElement, mountComponent } from '#test-harness';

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

  it('closes #settings-menu on Escape when open and on pause overlay click', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els?.settingsMenu);
    const els = el._els;

    els.btnSettings?.click();
    assert.equal(els.settingsMenu?.hidden, false);
    assert.equal(els.btnSettings?.getAttribute('aria-expanded'), 'true');
    assert.equal(els.stage.getAttribute('data-settings-open'), 'true');

    assert.ok(els.stage instanceof MockElement);
    els.stage.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {}, stopPropagation() {} });
    assert.equal(els.settingsMenu?.hidden, true);
    assert.equal(els.btnSettings?.getAttribute('aria-expanded'), 'false');
    assert.equal(els.stage.getAttribute('data-settings-open'), 'false');

    els.btnSettings?.click();
    assert.equal(els.settingsMenu?.hidden, false);
    els.pauseOverlay?.click();
    assert.equal(els.settingsMenu?.hidden, true);
    assert.equal(els.btnSettings?.getAttribute('aria-expanded'), 'false');
    assert.equal(els.stage.getAttribute('data-settings-open'), 'false');
    el.disconnectedCallback();
  });
});
