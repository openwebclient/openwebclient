import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AUTOPLAY_NEXT_STORAGE_KEY,
  DEFAULT_PLAYER_STATE,
  DEFAULT_SUBTITLE_DIAGNOSTICS,
  readStoredAutoplayNext,
  writeStoredAutoplayNext,
} from '@openwebclient/ui-player/sync/playerDefaults';

describe('playerDefaults', () => {
  it('provides frozen idle defaults and SSR-safe autoplay persistence', () => {
    assert.equal(AUTOPLAY_NEXT_STORAGE_KEY, 'sbc-player-autoplay-next');
    assert.equal(DEFAULT_PLAYER_STATE.autoplayNext, false);
    assert.equal(DEFAULT_PLAYER_STATE.frameRate, 24);
    assert.equal(DEFAULT_SUBTITLE_DIAGNOSTICS.status, 'off');
    assert.equal(readStoredAutoplayNext(), false);
    writeStoredAutoplayNext(false);
  });
});
