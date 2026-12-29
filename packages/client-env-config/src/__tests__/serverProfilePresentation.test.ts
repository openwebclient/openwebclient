import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus, createReactiveStore } from '@openwebclient/core';
import type { ServerConnectionProfile } from '@openwebclient/data-types/reactive-config';
import { createReactiveRuntimeConfig, RUNTIME_CONFIG_EVENTS } from '../reactiveConfig.ts';
import { normalizeServerConnectionProfile } from '../runtimeProfileValidation.ts';

describe('server profile presentation contracts (#200)', () => {
  it('preserves additive presentation fields in normalizeServerConnectionProfile', () => {
    const clean = normalizeServerConnectionProfile({
      id: 'srv-1',
      name: 'Reading Server',
      providerKind: 'jellyfin',
      serverUrl: 'https://media.example.com/',
      viaMiddleware: false,
      env: 'prod',
      defaultThemeId: 'warm-sepia',
      defaultDisplayMode: 'desktop-wide',
      autoApplyPresentation: true,
    });

    assert.equal(clean.defaultThemeId, 'warm-sepia');
    assert.equal(clean.defaultDisplayMode, 'desktop-wide');
    assert.equal(clean.autoApplyPresentation, true);
  });

  it('emits SERVER_PROFILE_CHANGED when setServerProfile switches active profile', () => {
    const store = createReactiveStore({ initialState: {} });
    const eventBus = createEventBus();
    const events: Array<{ previousId: string | null; currentId: string | null }> = [];

    eventBus.on<{ previous: ServerConnectionProfile | null; current: ServerConnectionProfile | null }>(
      RUNTIME_CONFIG_EVENTS.SERVER_PROFILE_CHANGED,
      (detail) => {
        events.push({ previousId: detail.previous?.id ?? null, currentId: detail.current?.id ?? null });
      },
    );

    const ctrl = createReactiveRuntimeConfig({ store, eventBus });
    ctrl.setServerProfile({
      id: 'srv-cinema',
      name: 'Cinema',
      providerKind: 'jellyfin',
      serverUrl: 'https://cinema.example.com',
      viaMiddleware: false,
      env: 'prod',
      defaultThemeId: 'midnight-cinema',
      defaultDisplayMode: 'tv-10ft',
    });

    assert.equal(events.length, 1);
    assert.deepEqual(events[0], { previousId: null, currentId: 'srv-cinema' });
    ctrl.dispose();
  });
});
