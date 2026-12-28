import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus, createReactiveStore } from '@openwebclient/core';
import type { OpenClientEnvConfig } from '../types.ts';
import {
  CANONICAL_BACKEND_ENVS,
  CANONICAL_CLIENT_ENVS,
  DEFAULT_ROOT_CONFIG,
  SERVER_PROVIDER_FLAVORS,
} from '../index.ts';
import { createReactiveRuntimeConfig, RUNTIME_CONFIG_EVENTS } from '../reactiveConfig.ts';
import { signRuntimeConfigOverlay } from '../signedOverlay.ts';
import { selectRuntimeConfig } from '../reactiveConfigSelectors.ts';

describe('createReactiveRuntimeConfig', () => {
  it('recomputes store slice on EventBus lifecycle transitions and skips duplicate no-ops', () => {
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const updates: Array<string> = [];

    eventBus.on(RUNTIME_CONFIG_EVENTS.UPDATED, (detail: unknown) => {
      const reason = typeof detail === 'object' && detail ? Reflect.get(detail, 'reason') : '';
      updates.push(String(reason));
    });

    const controller = createReactiveRuntimeConfig({
      store,
      eventBus,
      initialSignals: { href: 'http://localhost:5173/' },
      initialDeviceTargetId: 'desktop-web',
      now: () => '2026-12-28T00:00:00.000Z',
    });

    assert.equal(controller.getSnapshot().resolved.currentClientEnv, CANONICAL_CLIENT_ENVS.LOCAL);
    assert.equal(controller.getSnapshot().revision, 1);

    eventBus.emit(RUNTIME_CONFIG_EVENTS.LOCATION_CHANGED, { href: 'https://openwebclient-workbench--pr-42-abc.web.app/' });
    assert.equal(selectRuntimeConfig(store.getState())?.resolved.currentClientEnv, CANONICAL_CLIENT_ENVS.SBX);
    assert.equal(selectRuntimeConfig(store.getState())?.revision, 2);

    // Repeating identical href is a no-op and does not bump revision
    eventBus.emit(RUNTIME_CONFIG_EVENTS.LOCATION_CHANGED, { href: 'https://openwebclient-workbench--pr-42-abc.web.app/' });
    assert.equal(selectRuntimeConfig(store.getState())?.revision, 2);

    eventBus.emit(RUNTIME_CONFIG_EVENTS.SERVER_SWITCHED, {
      id: 'home-jellyfin',
      name: 'Home Jellyfin',
      providerKind: SERVER_PROVIDER_FLAVORS.JELLYFIN,
      serverUrl: 'https://home-bridge.example.com',
      viaMiddleware: true,
      middlewareUrl: 'https://home-bridge.example.com',
      env: 'pr',
    });
    assert.equal(selectRuntimeConfig(store.getState())?.activeProfile?.id, 'home-jellyfin');
    assert.equal(selectRuntimeConfig(store.getState())?.route.viaMiddleware, true);

    eventBus.emit(RUNTIME_CONFIG_EVENTS.DEVICE_CONTEXT_CHANGED, { targetId: 'tv-webos' });
    assert.equal(selectRuntimeConfig(store.getState())?.deviceTargetId, 'tv-webos');

    eventBus.emit(RUNTIME_CONFIG_EVENTS.OVERRIDES_UPDATED, { clientEnvOverride: CANONICAL_CLIENT_ENVS.PREPROD });
    assert.equal(selectRuntimeConfig(store.getState())?.resolved.currentClientEnv, CANONICAL_CLIENT_ENVS.PREPROD);

    eventBus.emit(RUNTIME_CONFIG_EVENTS.RESET);
    assert.equal(selectRuntimeConfig(store.getState())?.resolved.currentClientEnv, CANONICAL_CLIENT_ENVS.LOCAL);
    assert.deepEqual(updates, ['location-changed', 'server-switched', 'device-context-changed', 'overrides-updated', 'reset']);

    controller.dispose();
    eventBus.emit(RUNTIME_CONFIG_EVENTS.DEVICE_CONTEXT_CHANGED, { targetId: 'mobile-web' });
    assert.equal(selectRuntimeConfig(store.getState())?.deviceTargetId, 'desktop-web');
  });

  it('rejects embedded secrets in server profile and applies signed overlays', async () => {
    const store = createReactiveStore();
    const controller = createReactiveRuntimeConfig({
      store,
      initialSignals: { href: 'https://openwebclient-workbench.web.app/' },
    });

    const unsafeProfile = JSON.parse(
      JSON.stringify({
        id: 'bad',
        name: 'Bad',
        providerKind: 'jellyfin',
        serverUrl: 'https://media.example.com',
        viaMiddleware: false,
        env: 'prod',
        apiKey: 'secret-value',
      }),
    );
    assert.throws(() => controller.setServerProfile(unsafeProfile), /SECRET_LEAK_BLOCKED/i);

    const overlay = await signRuntimeConfigOverlay<Partial<OpenClientEnvConfig>>(
      {
        defaults: {
          ...DEFAULT_ROOT_CONFIG[CANONICAL_BACKEND_ENVS.PROD]!.defaults,
          defaultBackendFlavor: SERVER_PROVIDER_FLAVORS.OTT,
          notificationAutoDismissMs: 2500,
        },
      },
      'test-hmac-secret',
      { env: CANONICAL_BACKEND_ENVS.PROD, issuedAt: '2026-12-28T00:00:00.000Z' },
    );
    const updated = await controller.applyOverlay(overlay, 'test-hmac-secret');
    assert.equal(updated.resolved.config.defaults.defaultBackendFlavor, SERVER_PROVIDER_FLAVORS.OTT);
    assert.equal(updated.lastReason, 'overlay-applied');
  });
});
