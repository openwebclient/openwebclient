import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BACKEND_CONNECTION_PLUGIN_ID,
  BACKEND_CONNECTION_PROVIDER,
  BACKEND_CONNECTION_PROVIDERS,
  BACKEND_CONNECTION_STEP_ID,
  BACKEND_CONNECTION_STEP_IDS,
  BACKEND_DI_LAYER,
  BACKEND_DI_LAYERS,
  createBackendConnectionFlowPlugin,
  isBackendConnectionProvider,
  isBackendConnectionStepId,
  isBackendDiLayer,
  type BackendConnectionCompletion,
} from '@openwebclient/ui-account';

describe('createBackendConnectionFlowPlugin', () => {
  it('freezes BACKEND_DI_LAYER, BACKEND_CONNECTION_PROVIDER, and BACKEND_CONNECTION_STEP_ID with runtime guards', () => {
    assert.equal(Object.isFrozen(BACKEND_DI_LAYER), true);
    assert.deepEqual(BACKEND_DI_LAYERS, ['self-hosted', 'https-ott', 'local-mock']);
    for (const l of BACKEND_DI_LAYERS) assert.equal(isBackendDiLayer(l), true);
    assert.equal(isBackendDiLayer('cloud-only'), false);

    assert.equal(Object.isFrozen(BACKEND_CONNECTION_PROVIDER), true);
    assert.deepEqual(BACKEND_CONNECTION_PROVIDERS, ['jellyfin', 'openclient-ott', 'local-mock']);
    for (const p of BACKEND_CONNECTION_PROVIDERS) assert.equal(isBackendConnectionProvider(p), true);
    assert.equal(isBackendConnectionProvider('plex'), false);

    assert.equal(Object.isFrozen(BACKEND_CONNECTION_STEP_ID), true);
    assert.deepEqual(BACKEND_CONNECTION_STEP_IDS, ['layer', 'provider', 'server', 'authenticate']);
    for (const s of BACKEND_CONNECTION_STEP_IDS) assert.equal(isBackendConnectionStepId(s), true);
    assert.equal(isBackendConnectionStepId('finish'), false);
    assert.equal(BACKEND_CONNECTION_PLUGIN_ID, 'backend-connection');
  });

  it('completes immediately after Step 1 when Local Mock Sandbox is chosen', async () => {
    const completions: BackendConnectionCompletion[] = [];
    const plugin = createBackendConnectionFlowPlugin({ onComplete: (res) => { completions.push(res); } });
    const ctx = plugin.initialContext!();

    const s1 = await plugin.steps[0]!.validateAndAdvance({ layer: BACKEND_DI_LAYER.LOCAL_MOCK }, ctx);
    assert.equal(s1.ok, true);
    assert.equal(plugin.steps[1]!.shouldSkip?.(ctx), true);
    assert.equal(plugin.steps[2]!.shouldSkip?.(ctx), true);
    assert.equal(plugin.steps[3]!.shouldSkip?.(ctx), true);

    await plugin.onComplete?.(ctx);
    assert.equal(completions.length, 1);
    assert.equal(completions[0]?.layer, BACKEND_DI_LAYER.LOCAL_MOCK);
    assert.equal(completions[0]?.providerId, BACKEND_CONNECTION_PROVIDER.LOCAL_MOCK);
    assert.equal(completions[0]?.session, null);
  });

  it('auto-skips Step 2 for single provider, gates Step 3 on probe, and skips Step 4 when requiresAuth is false', async () => {
    const completions: BackendConnectionCompletion[] = [];
    const plugin = createBackendConnectionFlowPlugin({
      providers: [
        {
          id: BACKEND_CONNECTION_PROVIDER.OPENCLIENT_OTT,
          label: 'OpenClient OTT JSON',
          layer: BACKEND_DI_LAYER.HTTPS_OTT,
          requiresEndpoint: true,
          requiresAuth: false,
          probe: (url) => (url.includes('bad') ? { ok: false, error: 'Catalog unreachable' } : { ok: true, serverName: 'OTT Edge' }),
        },
      ],
      onComplete: (res) => { completions.push(res); },
    });

    const ctx = plugin.initialContext!();
    const s1 = await plugin.steps[0]!.validateAndAdvance({ layer: BACKEND_DI_LAYER.HTTPS_OTT }, ctx);
    assert.equal(s1.ok, true);
    assert.equal(plugin.steps[1]!.shouldSkip?.(ctx), true);
    assert.equal(plugin.steps[2]!.shouldSkip?.(ctx), false);
    assert.equal(plugin.steps[3]!.shouldSkip?.(ctx), true);

    const badProbe = await plugin.steps[2]!.validateAndAdvance({ serverUrl: 'https://bad.ott.local' }, ctx);
    assert.deepEqual(badProbe, { ok: false, error: 'Catalog unreachable' });

    const goodProbe = await plugin.steps[2]!.validateAndAdvance({ serverUrl: 'https://ott.local/catalog.json' }, ctx);
    assert.equal(goodProbe.ok, true);
    await plugin.onComplete?.(ctx);
    assert.equal(completions[0]?.serverName, 'OTT Edge');
    assert.equal(completions[0]?.serverUrl, 'https://ott.local/catalog.json');
  });

  it('shows Step 2 when multiple providers exist and completes Step 4 provider login', async () => {
    const completions: BackendConnectionCompletion[] = [];
    const plugin = createBackendConnectionFlowPlugin({
      providers: [
        {
          id: 'jellyfin-lan',
          label: 'Jellyfin LAN',
          layer: BACKEND_DI_LAYER.SELF_HOSTED,
          requiresEndpoint: true,
          requiresAuth: true,
          authMethods: ['password', 'quick-connect'],
          probe: () => ({ ok: true, serverName: 'Home JF', authMethods: ['password', 'quick-connect'] }),
          authenticate: ({ serverUrl, authMethod, username }) => ({
            ok: true,
            session: { serverUrl, serverName: 'Home JF', user: { id: 'u-1', name: username || authMethod }, accessToken: 'tok-abc' },
          }),
        },
        { id: 'emby-lan', label: 'Emby LAN', layer: BACKEND_DI_LAYER.SELF_HOSTED, requiresEndpoint: true, requiresAuth: true },
      ],
      onComplete: (res) => { completions.push(res); },
    });

    const ctx = plugin.initialContext!();
    await plugin.steps[0]!.validateAndAdvance({ layer: BACKEND_DI_LAYER.SELF_HOSTED }, ctx);
    assert.equal(plugin.steps[1]!.shouldSkip?.(ctx), false);
    const s2 = await plugin.steps[1]!.validateAndAdvance({ providerId: 'jellyfin-lan' }, ctx);
    assert.equal(s2.ok, true);
    const s3 = await plugin.steps[2]!.validateAndAdvance({ serverUrl: 'https://jf.home' }, ctx);
    assert.equal(s3.ok, true);
    const s4 = await plugin.steps[3]!.validateAndAdvance({ authMethod: 'password', username: 'alice', password: 'pw' }, ctx);
    assert.equal(s4.ok, true);
    await plugin.onComplete?.(ctx);
    assert.equal(completions[0]?.providerId, 'jellyfin-lan');
    assert.equal(completions[0]?.session?.accessToken, 'tok-abc');
  });
});
