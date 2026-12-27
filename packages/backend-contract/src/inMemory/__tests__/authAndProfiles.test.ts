import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createInMemoryAuthAndProfiles,
  type InMemoryStore,
} from '#contract/inMemory/authAndProfiles';

function makeStore(): InMemoryStore {
  return {
    isJellyfin: false,
    catalogItems: [],
    liveChannels: [],
    guidePrograms: [],
    session: {
      authenticated: false,
      user: { id: 'u-1', name: 'Guest', isAdmin: false, plan: 'premium' },
      activeProfileId: 'p-1',
    },
    profiles: [{ id: 'p-1', name: 'Primary', maturity: 'All' }],
    watchlistIds: new Set(),
    playedIds: new Set(),
    watchHistory: [],
    ratings: new Map(),
    playlists: [],
    timers: [],
    syncGroups: [],
    remoteSessions: [],
    libraryRefreshCount: 0,
  };
}

describe('createInMemoryAuthAndProfiles', () => {
  it('should support password, QuickConnect, device code sign-in, sign-out, and profile CRUD', async () => {
    const { auth, profiles } = createInMemoryAuthAndProfiles(makeStore());

    const signedIn = await auth.signInWithPassword({ username: 'brad' });
    assert.equal(signedIn.authenticated, true);
    assert.equal(auth.getSession().user.name, 'brad');

    const qc = await auth.initiateQuickConnect();
    assert.ok(qc.code && qc.secret);
    assert.equal((await auth.pollQuickConnect(qc.secret)).authenticated, true);

    const dc = await auth.initiateDeviceCode();
    assert.ok(dc.code && dc.deviceCode && dc.verificationUrl);
    assert.equal((await auth.pollDeviceCode(dc.deviceCode)).authenticated, true);

    assert.equal((await auth.signOut()).authenticated, false);
    assert.equal(auth.getSession().authenticated, false);

    const created = await profiles.upsert({ name: 'Kids', maturity: 'TV-Y', isKids: true });
    assert.ok(created.id);
    const updated = await profiles.upsert({ id: created.id, name: 'Kids Corner' });
    assert.equal(updated.name, 'Kids Corner');

    await profiles.select(created.id);
    assert.equal(auth.getSession().activeProfileId, created.id);

    await profiles.remove(created.id);
    assert.equal((await profiles.list()).some((p) => p.id === created.id), false);
  });
});
