import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { closeSettingsMenu, isSettingsMenuOpen } from '#player/sync/overlays/settingsMenuState';
import { mountComponent } from '#test-harness';

describe('settingsMenuState', () => {
  it('detects open state and resets hidden, aria-expanded, and data-settings-open on close', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    const els = el._els;
    assert.ok(els?.settingsMenu);
    const { settingsMenu } = els;

    assert.equal(isSettingsMenuOpen(els), false);
    assert.equal(closeSettingsMenu(els), false);

    settingsMenu.hidden = false;
    els.btnSettings?.setAttribute('aria-expanded', 'true');
    els.stage.setAttribute('data-settings-open', 'true');

    assert.equal(isSettingsMenuOpen(els), true);
    assert.equal(closeSettingsMenu(els), true);
    assert.equal(settingsMenu.hidden, true);
    assert.equal(els.btnSettings?.getAttribute('aria-expanded'), 'false');
    assert.equal(els.stage.getAttribute('data-settings-open'), 'false');
    el.disconnectedCallback();
  });
});
