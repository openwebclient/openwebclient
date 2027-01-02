import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AuthFlowPlugin, AuthFlowStepSpec } from '@openwebclient/data-types/account';
import {
  BACKEND_CONNECTION_PLUGIN_ID,
  BACKEND_CONNECTION_PROVIDER,
  BACKEND_CONNECTION_PROVIDERS,
  BACKEND_CONNECTION_STEP_ID,
  BACKEND_CONNECTION_STEP_IDS,
  BACKEND_DI_LAYER,
  BACKEND_DI_LAYERS,
  JELLYFIN_AUTH_METHOD,
  createBackendConnectionFlowPlugin,
  isBackendConnectionProvider,
  isBackendConnectionStepId,
  isBackendDiLayer,
  type BackendConnectionCompletion,
} from '@openwebclient/ui-account';

const requireInitialContext = (plugin: AuthFlowPlugin): Record<string, unknown> => {
  assert.ok(plugin.initialContext, 'expected plugin.initialContext to be defined');
  return plugin.initialContext();
};

const requireStep = (plugin: AuthFlowPlugin, index: number): AuthFlowStepSpec => {
  const step = plugin.steps[index];
  assert.ok(step, `expected step at index ${index}`);
  return step;
};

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
    const ctx = requireInitialContext(plugin);

    const s1 = await requireStep(plugin, 0).validateAndAdvance({ layer: BACKEND_DI_LAYER.LOCAL_MOCK }, ctx);
    assert.equal(s1.ok, true);
    assert.equal(requireStep(plugin, 1).shouldSkip?.(ctx), true);
    assert.equal(requireStep(plugin, 2).shouldSkip?.(ctx), true);
    assert.equal(requireStep(plugin, 3).shouldSkip?.(ctx), true);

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

    const ctx = requireInitialContext(plugin);
    const s1 = await requireStep(plugin, 0).validateAndAdvance({ layer: BACKEND_DI_LAYER.HTTPS_OTT }, ctx);
    assert.equal(s1.ok, true);
    assert.equal(requireStep(plugin, 1).shouldSkip?.(ctx), true);
    assert.equal(requireStep(plugin, 2).shouldSkip?.(ctx), false);
    assert.equal(requireStep(plugin, 3).shouldSkip?.(ctx), true);

    const badProbe = await requireStep(plugin, 2).validateAndAdvance({ serverUrl: 'https://bad.ott.local' }, ctx);
    assert.deepEqual(badProbe, { ok: false, error: 'Catalog unreachable' });

    const goodProbe = await requireStep(plugin, 2).validateAndAdvance({ serverUrl: 'https://ott.local/catalog.json' }, ctx);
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
          authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD, JELLYFIN_AUTH_METHOD.QUICK_CONNECT],
          probe: () => ({ ok: true, serverName: 'Home JF', authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD, JELLYFIN_AUTH_METHOD.QUICK_CONNECT] }),
          authenticate: ({ serverUrl, authMethod, username }) => ({
            ok: true,
            session: { serverUrl, serverName: 'Home JF', user: { id: 'u-1', name: username || authMethod }, accessToken: 'tok-abc' },
          }),
        },
        { id: 'emby-lan', label: 'Emby LAN', layer: BACKEND_DI_LAYER.SELF_HOSTED, requiresEndpoint: true, requiresAuth: true },
      ],
      onComplete: (res) => { completions.push(res); },
    });

    const ctx = requireInitialContext(plugin);
    await requireStep(plugin, 0).validateAndAdvance({ layer: BACKEND_DI_LAYER.SELF_HOSTED }, ctx);
    assert.equal(requireStep(plugin, 1).shouldSkip?.(ctx), false);
    const s2 = await requireStep(plugin, 1).validateAndAdvance({ providerId: 'jellyfin-lan' }, ctx);
    assert.equal(s2.ok, true);
    const s3 = await requireStep(plugin, 2).validateAndAdvance({ serverUrl: 'https://jf.home' }, ctx);
    assert.equal(s3.ok, true);
    const s4 = await requireStep(plugin, 3).validateAndAdvance({ authMethod: JELLYFIN_AUTH_METHOD.PASSWORD, username: 'alice', password: 'pw' }, ctx);
    assert.equal(s4.ok, true);
    await plugin.onComplete?.(ctx);
    assert.equal(completions[0]?.providerId, 'jellyfin-lan');
    assert.equal(completions[0]?.session?.accessToken, 'tok-abc');
  });
  it('surfaces Jellyfin explicitly in Step 1 and displays the chosen provider label in Step 3', async () => {
    const readFields = (step: AuthFlowStepSpec, ctx: Record<string, unknown>) =>
      (typeof step.fields === 'function' ? step.fields(ctx) : (step.fields ?? []));
    const plugin = createBackendConnectionFlowPlugin({ onComplete: () => {} });
    const ctx = requireInitialContext(plugin);
    const step1 = requireStep(plugin, 0);
    const layerField = readFields(step1, ctx)[0];
    const selfHostedOpt = layerField?.options?.find((opt) => opt.value === BACKEND_DI_LAYER.SELF_HOSTED);
    assert.equal(selfHostedOpt?.label, 'Jellyfin (Self-Hosted Media Server)');
    await step1.validateAndAdvance({ layer: BACKEND_DI_LAYER.SELF_HOSTED }, ctx);
    const step3Fields = readFields(requireStep(plugin, 2), ctx);
    assert.equal(step3Fields[0]?.name, 'providerLabel');
    assert.equal(step3Fields[0]?.value, 'Jellyfin Local / HTTPS');
  });
});
