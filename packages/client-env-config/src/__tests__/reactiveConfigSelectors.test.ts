import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createReactiveStore } from '@openwebclient/core';
import { CANONICAL_BACKEND_ENVS, CANONICAL_CLIENT_ENVS } from '../index.ts';
import { createReactiveRuntimeConfig } from '../reactiveConfig.ts';
import {
  RUNTIME_CONFIG_EVENTS,
  selectActiveBackendRoute,
  selectActiveServerProfile,
  selectResolvedEnvConfig,
  selectRuntimeConfig,
  selectRuntimeConfigFromStore,
  selectRuntimeConfigRevision,
} from '../reactiveConfigSelectors.ts';

describe('reactiveConfigSelectors', () => {
  it('returns safe fallbacks before store hydration and selects populated slice after init', () => {
    assert.equal(selectRuntimeConfig(null), null);
    assert.equal(selectResolvedEnvConfig(undefined), null);
    assert.equal(selectActiveBackendRoute({}), null);
    assert.equal(selectActiveServerProfile({}), null);
    assert.equal(selectRuntimeConfigRevision({}), 0);
    assert.ok(RUNTIME_CONFIG_EVENTS.SERVER_SWITCHED);

    const store = createReactiveStore();
    createReactiveRuntimeConfig({
      store,
      initialSignals: { href: 'https://openwebclient-workbench.web.app/' },
      initialDeviceTargetId: 'smart-tv-4k',
      now: () => '2026-12-28T00:00:00.000Z',
    });

    const slice = selectRuntimeConfigFromStore(store);
    assert.ok(slice);
    assert.equal(selectRuntimeConfigRevision(store.getState()), 1);
    assert.equal(selectResolvedEnvConfig(store.getState())?.currentClientEnv, CANONICAL_CLIENT_ENVS.WORKBENCH_PROD);
    assert.equal(selectActiveBackendRoute(store.getState())?.canonicalBackendEnv, CANONICAL_BACKEND_ENVS.PROD);
    assert.equal(slice.deviceTargetId, 'smart-tv-4k');
  });
});
