import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { APP_PATHS } from '@openwebclient/app-kit/routing';
import { createClientRouter, createEventBus, createReactiveStore } from '@openwebclient/core';
import { ACCOUNT_ACTION_KIND, ACCOUNT_SESSION_KIND } from '@openwebclient/data-types/account';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { buildAccountMenuContract, type WorkbenchAccountMenuBridgeDeps } from '../workbenchAccountMenuBridge.ts';

const createBaseDeps = (overrides: Partial<WorkbenchAccountMenuBridgeDeps> = {}): WorkbenchAccountMenuBridgeDeps => {
  const eventBus = createEventBus();
  const store = createReactiveStore({ eventBus });
  const router = createClientRouter({
    eventBus,
    routes: WORKBENCH_ROUTES,
    runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
  });
  return {
    router,
    store,
    getActiveBackend: () => null,
    getServerSummary: () => 'Local Mock',
    onAuthenticated: async () => {},
    ...overrides,
  };
};

describe('workbenchAccountMenuBridge', () => {
  it('projects lightweight Guest overlay navigating directly to /settings when logged out', () => {
    const contract = buildAccountMenuContract(createBaseDeps({
      getActiveBackend: () => ({
        flavor: 'jellyfin',
        backendId: 'in-memory-jellyfin',
        label: 'In-Memory Jellyfin',
        items: [],
        profiles: [{ id: 'p1', name: 'Guest', maturity: 'All Ages' }],
        capabilitiesSummary: 'Mock DI',
      }),
    }));

    assert.equal(contract.sessionKind, ACCOUNT_SESSION_KIND.ANONYMOUS);
    assert.equal(contract.identity.displayName, 'Guest');
    assert.equal(contract.profiles, undefined);
    assert.equal(contract.primaryAction.kind, ACCOUNT_ACTION_KIND.NAVIGATE);
    assert.equal(contract.primaryAction.targetPath, APP_PATHS.settings());
    assert.deepEqual(contract.links, []);
  });

  it('projects active backend identity, profiles, settings, switch backend, and sign out when logged in', () => {
    const contract = buildAccountMenuContract(createBaseDeps({
      getActiveBackend: () => ({
        flavor: 'jellyfin',
        backendId: 'jellyfin',
        label: 'Home Jellyfin',
        items: [],
        profiles: [
          { id: 'u1', name: 'Alice', maturity: 'All Ages' },
          { id: 'u2', name: 'Kids', maturity: 'PG' },
        ],
        capabilitiesSummary: 'Live Jellyfin DI',
      }),
    }));

    assert.equal(contract.sessionKind, ACCOUNT_SESSION_KIND.AUTHENTICATED);
    assert.equal(contract.identity.displayName, 'Alice');
    assert.ok(contract.identity.subtitle?.includes('Home Jellyfin'));
    assert.equal(contract.profiles?.length, 2);
    assert.equal(contract.primaryAction.kind, ACCOUNT_ACTION_KIND.MANAGE_CONNECTION);
    assert.deepEqual(contract.links.map((l) => l.path), [APP_PATHS.profiles(), APP_PATHS.settings(), '#sign-out']);
  });
});
