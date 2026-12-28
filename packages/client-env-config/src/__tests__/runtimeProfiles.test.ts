import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createPersistedStorage } from '@openwebclient/core/web/persistedStorage';
import {
  createRuntimeServerProfileStore,
  selectEnvBackendRoute,
  type ServerConnectionProfile,
} from '../runtimeProfiles.ts';
import { ClientEnvConfigError } from '../validators.ts';

function createMemoryDriver() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string): string | null => (map.has(k) ? (map.get(k) ?? null) : null),
    setItem: (k: string, v: string): void => { map.set(k, String(v)); },
    removeItem: (k: string): void => { map.delete(k); },
  };
}

describe('RuntimeServerProfileStore & selectEnvBackendRoute (#171)', () => {
  it('persists, switches, filters, updates lastConnectedAt, and rehydrates server profiles', () => {
    const storage = createPersistedStorage({ backend: createMemoryDriver(), namespace: 'rt-prof' });
    const store = createRuntimeServerProfileStore({
      storage,
      now: () => '2026-01-01T00:00:00Z',
      initialProfiles: [
        {
          id: 'local-jf',
          name: 'Local Jellyfin',
          providerKind: 'jellyfin',
          serverUrl: 'http://127.0.0.1:8096/',
          viaMiddleware: false,
          env: 'local',
        },
      ],
    });

    store.upsertProfile({
      id: 'prod-mw',
      name: 'Prod Gateway',
      providerKind: 'ott',
      serverUrl: 'https://api.ott.example.com/',
      viaMiddleware: true,
      middlewareUrl: 'https://mw.example.invalid/',
      env: 'prod',
    });

    assert.equal(store.listProfiles('prod').length, 1);
    assert.equal(store.setActiveProfile('prod-mw')?.middlewareUrl, 'https://mw.example.invalid');
    assert.equal(store.markConnected('prod-mw')?.lastConnectedAt, '2026-01-01T00:00:00Z');

    const rehydrated = createRuntimeServerProfileStore({ storage });
    assert.equal(rehydrated.listProfiles().length, 2);
    assert.equal(rehydrated.getActiveProfile()?.id, 'prod-mw');
    assert.equal(rehydrated.removeProfile('prod-mw'), true);
    assert.equal(rehydrated.getActiveProfile()?.id, 'local-jf');
    rehydrated.clear();
    assert.equal(rehydrated.listProfiles().length, 0);
  });

  it('rejects embedded secrets, non-local http URLs, embedded URL credentials, and unallowlisted hosts', () => {
    const store = createRuntimeServerProfileStore({ allowedHosts: ['media.example.invalid', '127.0.0.1'] });

    const withSecret: ServerConnectionProfile & { apiToken: string } = {
      id: 'bad-secret',
      name: 'Leaky',
      providerKind: 'jellyfin',
      serverUrl: 'https://media.example.invalid',
      viaMiddleware: false,
      env: 'prod',
      apiToken: 'super-secret-value',
    };
    assert.throws(() => store.upsertProfile(withSecret), ClientEnvConfigError);

    assert.throws(
      () =>
        store.upsertProfile({
          id: 'bad-http',
          name: 'Insecure Remote',
          providerKind: 'jellyfin',
          serverUrl: 'http://media.example.invalid',
          viaMiddleware: false,
          env: 'prod',
        }),
      /HTTPS required/,
    );

    assert.throws(
      () =>
        store.upsertProfile({
          id: 'bad-host',
          name: 'Blocked Host',
          providerKind: 'jellyfin',
          serverUrl: 'https://evil.example.invalid',
          viaMiddleware: false,
          env: 'prod',
        }),
      /allowedHosts/,
    );

    assert.throws(
      () =>
        store.upsertProfile({
          id: 'bad-creds',
          name: 'Creds in URL',
          providerKind: 'jellyfin',
          serverUrl: 'https://user:pass@media.example.invalid',
          viaMiddleware: false,
          env: 'prod',
        }),
      /Embedded credentials/,
    );
  });

  it('routes through middleware when viaMiddleware=true or falls back to env-config defaults', () => {
    const viaMw = selectEnvBackendRoute({
      activeProfile: {
        id: 'uat-mw',
        name: 'UAT Middleware',
        providerKind: 'jellyfin',
        serverUrl: 'https://jf-uat.example.invalid',
        viaMiddleware: true,
        middlewareUrl: 'https://bridge-uat.example.invalid',
        env: 'uat',
      },
    });
    assert.equal(viaMw.targetUrl, 'https://bridge-uat.example.invalid');
    assert.equal(viaMw.canonicalBackendEnv, 'preprod');
    assert.equal(viaMw.source, 'profile');

    const inferredPr = selectEnvBackendRoute({ href: 'https://openwebclient-workbench--pr-42.web.app/' });
    assert.equal(inferredPr.env, 'pr');
    assert.equal(inferredPr.canonicalBackendEnv, 'stg');
    assert.equal(inferredPr.source, 'env-config');
    assert.equal(inferredPr.targetUrl, 'https://jellyfin-stg.example.com');

    const localRoute = selectEnvBackendRoute({ env: 'local', providerKind: 'jellyfin' });
    assert.equal(localRoute.env, 'local');
    assert.equal(localRoute.targetUrl, 'http://localhost:8096');
  });
});
