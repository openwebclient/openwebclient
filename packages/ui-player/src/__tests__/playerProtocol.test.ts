import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PLAYER_CONTROL_SELECTOR,
  PLAYER_DATA_ATTR,
  PLAYER_DOM_EVENT,
  PLAYER_KEY,
  PLAYER_SHORTCUT_KEY,
  PLAYER_THRESHOLDS,
} from '#player/playerProtocol';
import { PLAYER_ELEMENT_SELECTOR } from '#player/sync/playback/playerElementSelectors';

describe('playerProtocol', () => {
  it('freezes DOM events, data attributes, keys, selectors, and numeric thresholds', () => {
    assert.equal(Object.isFrozen(PLAYER_DOM_EVENT), true);
    assert.equal(Object.isFrozen(PLAYER_DATA_ATTR), true);
    assert.equal(Object.isFrozen(PLAYER_KEY), true);
    assert.equal(Object.isFrozen(PLAYER_THRESHOLDS), true);
    assert.equal(Object.isFrozen(PLAYER_SHORTCUT_KEY), true);
    assert.equal(Object.isFrozen(PLAYER_CONTROL_SELECTOR), true);
    assert.equal(Object.isFrozen(PLAYER_ELEMENT_SELECTOR), true);

    assert.equal(PLAYER_DOM_EVENT.ACTION, 'sbc-player-action');
    assert.equal(PLAYER_DATA_ATTR.FULLSCREEN, 'data-fullscreen');
    assert.equal(PLAYER_KEY.ESCAPE, 'Escape');
    assert.equal(PLAYER_SHORTCUT_KEY.PLAY_PAUSE, 'k');
    assert.equal(PLAYER_ELEMENT_SELECTOR.STAGE, '.stage');
    assert.equal(PLAYER_THRESHOLDS.SUBTITLE_UNAVAILABLE_RESET_MS, 4000);
  });
});
