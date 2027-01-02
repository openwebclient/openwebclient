import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYBACK_STATUS } from '@openwebclient/data-types/player';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { setPlayerLoadingState, syncPauseOverlay } from '#player/sync/playerLoading';
import { mountComponent } from '#test-harness';

describe('playerLoading', () => {
  it('updates loadingState only when changed and refreshes status UI', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.equal(setPlayerLoadingState(el, 'idle'), false);
    assert.equal(setPlayerLoadingState(el, 'loading'), true);
    assert.equal(el._state.loadingState, 'loading');
    assert.equal(setPlayerLoadingState(el, 'loading'), false);
    el.disconnectedCallback();
  });

  it('closes #settings-menu when syncPauseOverlay shows the pause overlay', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els?.settingsMenu);
    el._els.settingsMenu.hidden = false;
    el._els.btnSettings?.setAttribute('aria-expanded', 'true');
    el._els.stage.setAttribute('data-settings-open', 'true');

    syncPauseOverlay(el._els, { status: PLAYBACK_STATUS.PAUSED, autoplayBlocked: false }, 'idle', true);

    assert.equal(el._els.settingsMenu.hidden, true);
    assert.equal(el._els.btnSettings?.getAttribute('aria-expanded'), 'false');
    assert.equal(el._els.stage.getAttribute('data-settings-open'), 'false');
    el.disconnectedCallback();
  });
});
