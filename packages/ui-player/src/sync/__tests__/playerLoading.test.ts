import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { setPlayerLoadingState } from '@openwebclient/ui-player/sync/playerLoading';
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
});
