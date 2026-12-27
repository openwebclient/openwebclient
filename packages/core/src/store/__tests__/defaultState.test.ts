import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BUILT_IN_REDUCERS,
  createDefaultClientState,
} from '#core/store/defaultState';

describe('defaultState & BUILT_IN_REDUCERS', () => {
  it('should return fresh default ClientState snapshots and apply built-in reducers purely', () => {
    const s1 = createDefaultClientState();
    const s2 = createDefaultClientState();
    assert.notEqual(s1, s2);
    assert.equal(s1.route.path, '/');
    assert.equal(s1.settings.appLanguage, 'en-US');

    const toggled = BUILT_IN_REDUCERS['WATCHLIST/TOGGLE']?.(s1, { id: 'ep-1', title: 'Ep 1' }, { type: 'WATCHLIST/TOGGLE' });
    assert.equal(toggled?.watchlist.length, 1);

    const toggledOff = toggled
      ? BUILT_IN_REDUCERS['WATCHLIST/TOGGLE']?.(toggled, { id: 'ep-1' }, { type: 'WATCHLIST/TOGGLE' })
      : undefined;
    assert.equal(toggledOff?.watchlist.length, 0);

    const flagged = BUILT_IN_REDUCERS['FLAGS/SET']?.(s1, { skipIntro: false }, { type: 'FLAGS/SET' });
    assert.equal(flagged?.featureFlags['skipIntro'], false);
  });
});
