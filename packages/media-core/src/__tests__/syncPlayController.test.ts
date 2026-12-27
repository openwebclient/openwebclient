import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInMemoryBackendAdapter } from '@openwebclient/backend-contract';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createSyncPlayController } from '#src/syncPlayController';

describe('createSyncPlayController', () => {
  it('creates a SyncPlay group, sends playback commands, and leaves cleanly', async () => {
    const eventBus = createEventBus();
    const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    const syncPlay = createSyncPlayController({ backend, eventBus });

    await syncPlay.createGroup('Watch Room');
    assert.equal(syncPlay.getState().activeGroup?.name, 'Watch Room');
    await syncPlay.sendCommand('pause');
    await syncPlay.leaveGroup();
    assert.equal(syncPlay.getState().activeGroup, null);
  });
});
