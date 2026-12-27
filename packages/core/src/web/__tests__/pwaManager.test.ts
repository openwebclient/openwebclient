import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createPwaManager } from '#core/web/pwaManager';

describe('createPwaManager', () => {
  it('should handle unsupported SW and registration failure cleanly', async () => {
    const unsupported = createPwaManager({ serviceWorker: null });
    assert.equal(unsupported.supported, false);
    assert.equal((await unsupported.register()).registered, false);
    assert.equal(await unsupported.checkForUpdate(), false);
    assert.equal(unsupported.applyUpdate(), false);

    const failing = createPwaManager({
      serviceWorker: {
        async register() { throw new Error('SW_BLOCKED'); },
      },
    });
    assert.equal((await failing.register()).reason, 'SW_BLOCKED');
  });

  it('should register SW, handle updatefound & waiting worker applyUpdate, and build offline shell manifest', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('pwa:registered', () => events.push('registered'));
    bus.on('pwa:update-ready', () => events.push('update-ready'));
    bus.on('pwa:update-applied', () => events.push('update-applied'));

    let posted: unknown = null;
    let updateCalled = false;
    let triggerUpdateFound: () => void = () => {
      assert.fail('updatefound listener was not registered');
    };

    const pwa = createPwaManager({
      scriptUrl: './sw.js',
      scope: './',
      eventBus: bus,
      serviceWorker: {
        async register() {
          return {
            waiting: { postMessage: (m) => { posted = m; } },
            update: async () => { updateCalled = true; },
            addEventListener: (_t, fn) => { triggerUpdateFound = fn; },
          };
        },
      },
    });

    assert.equal(pwa.supported, true);
    assert.equal((await pwa.register()).registered, true);
    triggerUpdateFound();
    assert.equal(await pwa.checkForUpdate(), true);
    assert.equal(updateCalled, true);
    assert.equal(pwa.applyUpdate(), true);
    assert.deepEqual(posted, { type: 'SKIP_WAITING' });
    assert.ok(events.includes('registered'));
    assert.ok(events.includes('update-ready'));
    assert.ok(events.includes('update-applied'));

    const manifest = pwa.buildOfflineShellManifest({ version: '1.2.3', assets: ['./assets/app.js'] });
    assert.equal(manifest.cacheName, 'openclient-shell-1.2.3');
    assert.ok(manifest.precacheUrls.includes('./version.json'));
    assert.ok(manifest.precacheUrls.includes('./assets/app.js'));
  });
});
