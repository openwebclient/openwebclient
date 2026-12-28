import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core';
import { createClientRouter } from '@openwebclient/core/router';
import { createDeviceContext, createInputManager } from '@openwebclient/platform';
import { SbcDevToolsOverlay } from '@openwebclient/ui-chrome';
import { mountAppDevTools } from '../mountAppDevTools.ts';

describe('app-kit/devtools/mountAppDevTools', () => {
  it('mounts DevTools overlay, records bus events, toggles state, and tears down cleanly', () => {
    const prevDoc = globalThis.document;
    Reflect.set(globalThis, 'document', { addEventListener() {}, removeEventListener() {} });

    try {
      const eventBus = createEventBus();
      const device = createDeviceContext({ targetId: 'desktop-web' });
      const input = createInputManager({ eventBus, deviceContext: device });
      const player = { getState: () => ({ status: 'playing', upNextItem: null }) };
      const router = createClientRouter({
        eventBus,
        routes: [{ path: '/', view: 'home' }],
        runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
      });
      const overlayHolder: object = { el: new SbcDevToolsOverlay() };
      const overlay: SbcDevToolsOverlay = Reflect.get(overlayHolder, 'el');
      let openCount = 0;

      const handle = mountAppDevTools({
        appName: 'AppKit Test',
        version: '0.1.0',
        overlayEl: overlay,
        registeredComponentsCount: 12,
        getDeviceContext: () => device,
        getInputManager: () => input,
        getPlayer: () => player,
        getBackendFlavor: () => 'jellyfin',
        getBackendId: () => 'local',
        getCapabilitySummary: () => 'Desktop Web',
        getTelemetrySnapshot: () => ({ ok: 1 }),
        onSelectTheme() {},
        onSelectTarget() {},
        onSelectBackend() {},
        onToggleOpen: () => { openCount += 1; },
        router,
        eventBus,
      });

      assert.equal(handle.isOpen(), false);
      handle.toggle();
      assert.equal(handle.isOpen(), true);
      assert.equal(openCount, 1);
      eventBus.emit('playback:play', { id: '1' });
      handle.close();
      assert.equal(handle.isOpen(), false);
      handle.teardown();
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
