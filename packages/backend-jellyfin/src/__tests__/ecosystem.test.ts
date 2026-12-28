import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinEcosystem } from '#jellyfin/ecosystem';

describe('createJellyfinEcosystem', () => {
  it('should execute LiveTV, SyncPlay, remote sessions, offline downloads, and admin endpoints', async () => {
    const state: JellyfinAdapterState = { accessToken: 'tok-eco', userId: 'u-1', currentUser: null };

    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      fetchImpl: async (url) => {
        const parsed = new URL(url);
        let payload: unknown = { Items: [{ Id: 'ch-1', Name: 'Ch 1' }] };
        if (parsed.pathname === '/SyncPlay/List' || parsed.pathname === '/Sessions') {
          payload = [{ Id: 'row-1', id: 'row-1' }];
        } else if (parsed.pathname === '/SyncPlay/New') {
          payload = { GroupId: 'g-1', GroupName: 'Movie Night' };
        } else if (parsed.pathname === '/SyncPlay/Join') {
          payload = { GroupId: 'g-1' };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => payload,
        };
      },
    });

    const eco = createJellyfinEcosystem({ request, state, origin: 'https://jf.local' });

    assert.equal((await eco.liveTv.getChannels()).length, 1);
    assert.equal((await eco.liveTv.getGuide({ startIso: '2026-01-01', endIso: '2026-01-02' })).length, 1);
    assert.equal((await eco.liveTv.listTimers()).length, 1);
    await eco.liveTv.scheduleTimer({ programId: 'p-1', channelId: 'ch-1', name: 'News' });
    assert.deepEqual(await eco.liveTv.cancelTimer('t-1'), { cancelled: 't-1' });

    assert.equal((await eco.syncPlay.listGroups()).length, 1);
    assert.equal((await eco.syncPlay.createGroup({ name: 'Movie Night' })).id, 'g-1');
    assert.equal((await eco.syncPlay.joinGroup({ groupId: 'g-1' })).id, 'g-1');
    await eco.syncPlay.sendCommand({ groupId: 'g-1', command: 'play' });
    await eco.syncPlay.sendCommand({ groupId: 'g-1', command: 'pause' });
    await eco.syncPlay.sendCommand({ groupId: 'g-1', command: 'seek', positionSec: 30 });
    await assert.rejects(() => eco.syncPlay.sendCommand({ command: 'rewind' }), /Unsupported SyncPlay/);
    await eco.syncPlay.leaveGroup();

    assert.equal((await eco.sessions.listRemoteSessions()).length, 1);
    await eco.sessions.sendRemoteCommand({ sessionId: 's-1', command: 'playItem', itemId: 'it-1' });
    await eco.sessions.sendRemoteCommand({ sessionId: 's-1', command: 'Pause' });

    const dl = await eco.downloads.requestOfflineEntitlement('it-1');
    assert.ok(dl.downloadUrl.includes('/Items/it-1/Download'));
    assert.ok(dl.downloadUrl.includes('api_key=tok-eco'));

    await eco.admin.getServerInfo();
    await eco.admin.getPublicServerInfo();
    assert.deepEqual(await eco.admin.triggerLibraryRefresh(), { refreshStarted: true });
    assert.deepEqual(await eco.admin.triggerLibraryScan('lib-movies'), { refreshStarted: true, libraryId: 'lib-movies' });
    assert.equal((await eco.admin.listVirtualFolders()).length, 0);
    assert.equal((await eco.admin.listScheduledTasks()).length, 0);
    assert.deepEqual(await eco.admin.runScheduledTask('t-1'), { started: true, taskId: 't-1' });
    assert.deepEqual(await eco.admin.stopScheduledTask('t-1'), { stopped: true, taskId: 't-1' });
    assert.equal((await eco.admin.getActivityLog(10)).length, 1);
  });
});
