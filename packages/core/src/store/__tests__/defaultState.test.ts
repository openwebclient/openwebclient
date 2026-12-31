import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BUILT_IN_REDUCERS,
  STORE_ACTIONS,
  createDefaultClientState,
} from '#core/store/defaultState';

describe('defaultState & BUILT_IN_REDUCERS', () => {
  it('should return fresh default ClientState snapshots, cover all STORE_ACTIONS exhaustively, and apply reducers purely', () => {
    assert.deepEqual(
      Object.keys(BUILT_IN_REDUCERS).sort(),
      Object.values(STORE_ACTIONS).sort(),
    );

    const s1 = createDefaultClientState();
    const s2 = createDefaultClientState();
    assert.notEqual(s1, s2);
    assert.equal(s1.route.path, '/');
    assert.equal(s1.settings.appLanguage, 'en-US');

    const toggled = BUILT_IN_REDUCERS[STORE_ACTIONS.WATCHLIST_TOGGLE]?.(s1, { id: 'ep-1', title: 'Ep 1' }, { type: STORE_ACTIONS.WATCHLIST_TOGGLE });
    assert.equal(toggled?.watchlist.length, 1);

    const toggledOff = toggled
      ? BUILT_IN_REDUCERS[STORE_ACTIONS.WATCHLIST_TOGGLE]?.(toggled, { id: 'ep-1' }, { type: STORE_ACTIONS.WATCHLIST_TOGGLE })
      : undefined;
    assert.equal(toggledOff?.watchlist.length, 0);

    const flagged = BUILT_IN_REDUCERS[STORE_ACTIONS.FLAGS_SET]?.(s1, { skipIntro: false }, { type: STORE_ACTIONS.FLAGS_SET });
    assert.equal(flagged?.featureFlags['skipIntro'], false);
  });
});
