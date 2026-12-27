import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { InMemoryStore } from '#contract/inMemory/authAndProfiles';
import { createInMemoryEcosystem } from '#contract/inMemory/ecosystem';

function makeEcoStore(): InMemoryStore {
  return {
    isJellyfin: true,
    catalogItems: [],
    liveChannels: [],
    guidePrograms: [],
    session: { authenticated: true, user: { id: 'u', name: 'U', isAdmin: true }, activeProfileId: 'p' },
    profiles: [],
    watchlistIds: new Set(),
    playedIds: new Set(),
    watchHistory: [],
    ratings: new Map(),
    playlists: [],
    timers: [],
    syncGroups: [],
    remoteSessions: [{ id: 'sess-1', deviceName: 'TV', client: 'OpenClient', nowPlaying: null }],
    libraryRefreshCount: 0,
  };
}

describe('createInMemoryEcosystem', () => {
  it('should manage DVR timers, SyncPlay groups, remote sessions, downloads, and server admin info', async () => {
    const eco = createInMemoryEcosystem(makeEcoStore(), () => 'jellyfin-in-memory');

    const timer = await eco.liveTv.scheduleTimer({ programId: 'prog-1', channelId: 'ch-1', name: 'News' });
    assert.ok(timer.id);
    assert.ok((await eco.liveTv.listTimers()).some((t) => t.id === timer.id));
    await eco.liveTv.cancelTimer(timer.id);
    assert.equal((await eco.liveTv.listTimers()).some((t) => t.id === timer.id), false);

    const group = await eco.syncPlay.createGroup({ name: 'Friday Night' });
    assert.equal(group.name, 'Friday Night');
    await eco.syncPlay.joinGroup({ groupId: group.id });
    await eco.syncPlay.sendCommand({ groupId: group.id, command: 'play', positionSec: 45 });
    await eco.syncPlay.leaveGroup();

    await eco.sessions.sendRemoteCommand({ sessionId: 'sess-1', command: 'Pause' });
    const dl = await eco.downloads.requestOfflineEntitlement('ep-1');
    assert.ok(dl.downloadUrl.includes('ep-1'));

    const info = await eco.admin.getServerInfo();
    assert.ok(info.provider.includes('jellyfin'));
    assert.ok(await eco.admin.triggerLibraryRefresh());

    await assert.rejects(() => eco.syncPlay.joinGroup({ groupId: 'missing' }), /not found/);
    await assert.rejects(() => eco.sessions.sendRemoteCommand({ sessionId: 'missing', command: 'Pause' }), /not found/);
  });
});
