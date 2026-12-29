import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createClientRouter, createEventBus } from '@openwebclient/core';
import { createDeviceContext, createInputManager } from '@openwebclient/platform';
import { createPlaybackEngine } from '@openwebclient/media-core';
import { SbcDevToolsOverlay } from '@openwebclient/ui-chrome';
import { mountComponent } from '#test-harness';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { mountWorkbenchDevTools } from '../catalogAndDevTools.ts';

describe('workbench/bridges/catalogAndDevTools', () => {
  it('mounts DevTools overlay snapshot, tracks event bus activity, and toggles open state', () => {
    const prevDoc = globalThis.document;
    Reflect.set(globalThis, 'document', {
      addEventListener() {},
      removeEventListener() {},
    });
    try {
      const eventBus = createEventBus();
      const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
      const inputManager = createInputManager({ eventBus, deviceContext });
      const player = createPlaybackEngine({ deviceContext, eventBus });
      const router = createClientRouter({
        eventBus,
        routes: WORKBENCH_ROUTES,
        runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
      });
      const { el } = mountComponent(SbcDevToolsOverlay);

      let openEvents = 0;
      const dt = mountWorkbenchDevTools({
        overlayEl: el,
        getDeviceContext: () => deviceContext,
        getInputManager: () => inputManager,
        getPlayer: () => player,
        getBackendFlavor: () => 'jellyfin',
        getBackendId: () => 'local',
        getCapabilitySummary: () => 'Desktop Web',
        getTelemetrySnapshot: () => ({ custom: 1 }),
        onSelectTheme() {},
        onSelectTarget() {},
        onSelectBackend() {},
        onToggleOpen: () => { openEvents += 1; },
        router,
        eventBus,
      });

      assert.equal(dt.isOpen(), false);
      dt.toggle();
      assert.equal(dt.isOpen(), true);
      assert.equal(openEvents, 1);
      eventBus.emit('playback:play', { itemId: '1' });
      dt.close();
      assert.equal(dt.isOpen(), false);
      dt.teardown();
      el.disconnectedCallback();
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
