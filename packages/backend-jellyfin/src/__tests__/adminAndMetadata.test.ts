import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { createJellyfinAdminAndMetadata } from '#jellyfin/adminAndMetadata';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';

describe('createJellyfinAdminAndMetadata', () => {
  it('should invoke adminExtended, metadata, and startup wizard REST endpoints', async () => {
    const calls: Array<{ method: string; path: string }> = [];
    const state: JellyfinAdapterState = { accessToken: 'tok', userId: 'u-1', currentUser: null };

    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      fetchImpl: async (url, init) => {
        const parsed = new URL(url);
        calls.push({ method: init?.method || 'GET', path: parsed.pathname });
        let payload: unknown = {};
        if (
          parsed.pathname === '/Users'
          || parsed.pathname === '/ScheduledTasks'
          || parsed.pathname === '/System/Logs'
          || parsed.pathname === '/Items/RemoteSearch/Movie'
        ) {
          payload = [{ Id: 'row-1', id: 'row-1' }];
        } else if (parsed.pathname === '/Auth/Keys') {
          payload = { Items: [{ AccessToken: 'k-1' }] };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => payload,
        };
      },
    });

    const sut = createJellyfinAdminAndMetadata({ request, state });

    assert.equal((await sut.adminExtended.listUsers()).length, 1);
    assert.equal((await sut.adminExtended.listScheduledTasks()).length, 1);
    assert.deepEqual(await sut.adminExtended.runScheduledTask('task-1'), { started: true, taskId: 'task-1' });
    assert.deepEqual(await sut.adminExtended.stopScheduledTask('task-1'), { stopped: true, taskId: 'task-1' });
    assert.equal((await sut.adminExtended.listApiKeys()).length, 1);
    assert.deepEqual(await sut.adminExtended.createApiKey('OpenClient'), { created: true, appName: 'OpenClient' });
    assert.deepEqual(await sut.adminExtended.revokeApiKey('k-1'), { revoked: true, key: 'k-1' });
    assert.equal((await sut.adminExtended.listServerLogs()).length, 1);

    assert.deepEqual(await sut.metadata.updateItem('it-1', { Name: 'Renamed' }), { updated: true, itemId: 'it-1' });
    assert.equal((await sut.metadata.identifyItem('it-1', { Name: 'Cosmos' })).length, 1);
    await sut.metadata.createCollection('Favorites', ['it-1', 'it-2']);

    assert.deepEqual(await sut.wizard.updateStartupConfiguration({ UICulture: 'en-US' }), { saved: true });
    assert.deepEqual(await sut.wizard.createInitialAdminUser({ name: 'root', password: 'pw' }), { saved: true });
    assert.deepEqual(await sut.wizard.completeStartupWizard(), { completed: true });
    assert.ok(calls.some((c) => c.path === '/Startup/Complete'));
  });
});
