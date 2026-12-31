import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createReactiveStore } from '#core/store/createReactiveStore';
import { createDefaultClientState, type ClientState } from '#core/store/defaultState';
import type { ReactiveStore } from '#core/types';

describe('createReactiveStore', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sut: ReactiveStore<ClientState>;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createReactiveStore({
      initialState: createDefaultClientState(),
      eventBus,
    });
  });

  it('should handle session, profile, settings, and playhead reducer transitions', () => {
    sut.dispatch('AUTH/SET_SESSION', {
      status: 'authenticated',
      user: { name: 'Alex' },
      token: 'tok-1',
    });
    sut.dispatch('PROFILE/SELECT', 'prof-kids');
    sut.dispatch('SETTINGS/UPDATE', { appLanguage: 'ar-SA', textDirection: 'rtl' });
    sut.dispatch('PLAYHEAD/UPDATE', {
      itemId: 'ep-1',
      positionSec: 42,
      durationSec: 120,
      state: 'playing',
    });

    const state = sut.getState();
    assert.equal(state.session.authenticated, true);
    assert.equal(state.profiles.activeProfileId, 'prof-kids');
    assert.equal(state.settings.textDirection, 'rtl');
    assert.equal(state.playhead.positionSec, 42);
  });

  it('should record and clear watch history and manage notifications', () => {
    sut.dispatch('HISTORY/RECORD', { id: 'm1', title: 'Movie 1' });
    assert.equal(sut.getState().watchHistory.length, 1);

    sut.dispatch('HISTORY/CLEAR');
    assert.equal(sut.getState().watchHistory.length, 0);

    sut.dispatch('NOTIFICATION/PUSH', { id: 'n1', message: 'Saved' });
    sut.dispatch('NOTIFICATION/PUSH', { id: 'n2', message: 'Saved' });
    assert.equal(sut.getState().notifications.length, 1);

    sut.dispatch('NOTIFICATION/PUSH', { id: 'n3', message: 'Updated' });
    assert.equal(sut.getState().notifications.length, 2);

    sut.dispatch('NOTIFICATION/DISMISS', 'n1');
    assert.equal(sut.getState().notifications.length, 1);
    sut.dispatch('NOTIFICATION/DISMISS', 'n3');
    assert.equal(sut.getState().notifications.length, 0);
  });

  it('should notify store.select subscribers only when selected slice changes', () => {
    const emitted: unknown[] = [];
    eventBus.on('store:STATE/PATCH', (ev) => {
      const action = ev && typeof ev === 'object' ? Reflect.get(ev, 'action') : undefined;
      if (action && typeof action === 'object') {
        emitted.push(Reflect.get(action, 'type'));
      }
    });

    const observed: number[] = [];
    const unsub = sut.select(
      (s) => s.watchlist.length,
      (len) => observed.push(len),
    );

    sut.dispatch('SETTINGS/UPDATE', { closedCaptions: true });
    sut.dispatch('STATE/PATCH', { watchlist: [{ id: 'x' }] });
    unsub();

    assert.deepEqual(observed, [0, 1]);
    assert.deepEqual(emitted, ['STATE/PATCH']);
  });
});
