import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  EPISODE_DRAWER_ATTR,
  EPISODE_DRAWER_OBSERVED_ATTRS,
  PLAYER_CHROME_DATA_ATTR,
  PLAYER_CHROME_EVENT,
  PLAYER_CHROME_KEY,
} from '#src/playerChromeProtocol';

describe('playerChromeProtocol', () => {
  it('freezes chrome events, keys, attributes, and data hooks', () => {
    assert.equal(Object.isFrozen(PLAYER_CHROME_EVENT), true);
    assert.equal(Object.isFrozen(PLAYER_CHROME_KEY), true);
    assert.equal(Object.isFrozen(EPISODE_DRAWER_ATTR), true);
    assert.equal(Object.isFrozen(EPISODE_DRAWER_OBSERVED_ATTRS), true);
    assert.equal(Object.isFrozen(PLAYER_CHROME_DATA_ATTR), true);

    assert.equal(PLAYER_CHROME_EVENT.PLAYER_ACTION, 'sbc-player-action');
    assert.equal(PLAYER_CHROME_KEY.ESCAPE, 'Escape');
    assert.ok(EPISODE_DRAWER_OBSERVED_ATTRS.includes(EPISODE_DRAWER_ATTR.OPEN));
    assert.equal(PLAYER_CHROME_DATA_ATTR.THEATER, 'data-theater');
  });
});
