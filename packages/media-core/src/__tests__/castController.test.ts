import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createInMemoryBackendAdapter } from '@openwebclient/backend-contract';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createCastController } from '#src/castController';

describe('createCastController', () => {
  it('discovers sessions, selects a target, and sends cast commands', async () => {
    const eventBus = createEventBus();
    const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    const cast = createCastController({ backend, eventBus });

    const sessions = await cast.discoverSessions();
    assert.ok(sessions.length >= 1);
    const firstSessionId = sessions[0]?.['id'];
    assert.equal(typeof firstSessionId, 'string');
    cast.selectTarget(typeof firstSessionId === 'string' ? firstSessionId : null);
    const cmd = await cast.sendCommand('Pause');
    assert.ok(cmd);
  });
});
