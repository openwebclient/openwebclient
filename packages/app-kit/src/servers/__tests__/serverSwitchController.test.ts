import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createServerSwitchController } from '../serverSwitchController.ts';

describe('app-kit/servers/serverSwitchController', () => {
  it('validates custom servers, switches flavors with callbacks, and reports summary', async () => {
    const notifications: string[] = [];
    const flavors: string[] = [];
    let stateChanges = 0;

    const controller = createServerSwitchController({
      storageKey: 'test:ctrl:v1',
      storage: null,
      protectedServerIds: ['jf'],
      defaultServers: [
        { id: 'jf', name: 'Jellyfin', targetUrl: 'https://demo.invalid/jf', mode: 'direct', flavor: 'jellyfin' },
      ],
      onNotify: (msg) => { notifications.push(msg); },
      onFlavorSwitch: (flavor) => { flavors.push(flavor); },
      onStateChange: () => { stateChanges += 1; },
    });

    assert.equal(controller.getSummary(), 'Jellyfin (direct)');
    const invalid = await controller.saveCustomServer({ name: 'Bad', targetUrl: 'not-a-url', flavor: 'ott' });
    assert.equal(invalid.ok, false);

    const saved = await controller.saveCustomServer({ name: 'OTT', targetUrl: 'https://ott.invalid', flavor: 'ott' });
    assert.equal(saved.ok, true);
    assert.deepEqual(flavors, ['ott']);
    assert.ok(notifications.length >= 1);
    assert.ok(stateChanges >= 1);
  });
});
