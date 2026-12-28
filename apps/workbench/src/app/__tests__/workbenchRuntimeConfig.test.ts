import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus, createReactiveStore } from '@openwebclient/core';
import { CANONICAL_CLIENT_ENVS, selectRuntimeConfig } from '@openwebclient/client-env-config';
import { MIDDLEWARE_SERVER_SWITCH_EVENT } from '@openwebclient/middleware/client';
import { initWorkbenchRuntimeConfig } from '../workbenchRuntimeConfig.ts';

describe('workbenchRuntimeConfig', () => {
  it('syncs store.runtimeConfig on location, device, and server switch events and resolves ops URL', () => {
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const eventTarget = new EventTarget();

    const bridge = initWorkbenchRuntimeConfig({
      store,
      eventBus,
      href: 'https://openwebclient-workbench.web.app/',
      deviceTargetId: 'desktop-web',
      eventTarget,
    });

    assert.equal(selectRuntimeConfig(store.getState())?.resolved.currentClientEnv, CANONICAL_CLIENT_ENVS.WORKBENCH_PROD);
    assert.ok(bridge.getOpsSignalsEndpointUrl());
    assert.equal(bridge.getOpsSignalsEndpointUrl('https://custom.ops.example/ingest'), 'https://custom.ops.example/ingest');

    bridge.notifyDeviceTarget('smart-tv-4k');
    assert.equal(selectRuntimeConfig(store.getState())?.deviceTargetId, 'smart-tv-4k');

    bridge.notifyLocation('https://openwebclient-workbench--pr-17-abc.web.app/settings');
    assert.equal(selectRuntimeConfig(store.getState())?.resolved.currentClientEnv, CANONICAL_CLIENT_ENVS.SBX);

    eventTarget.dispatchEvent(
      new CustomEvent(MIDDLEWARE_SERVER_SWITCH_EVENT, {
        detail: {
          previous: null,
          current: {
            id: 'local-jf',
            name: 'Local Jellyfin',
            targetUrl: 'http://127.0.0.1:8096',
            gatewayUrl: 'https://bridge.example.com',
            mode: 'gateway',
            flavor: 'jellyfin',
            active: true,
          },
          negotiation: {
            mode: 'gateway',
            reason: 'Gateway enabled',
            requiresPrivateNetworkAccess: false,
            mixedContentBlocked: false,
            targetOrigin: 'http://127.0.0.1:8096',
            gatewayOrigin: 'https://bridge.example.com',
          },
        },
      }),
    );

    const activeProfile = selectRuntimeConfig(store.getState())?.activeProfile;
    assert.equal(activeProfile?.id, 'local-jf');
    assert.equal(activeProfile?.viaMiddleware, true);

    bridge.dispose();
  });
});
