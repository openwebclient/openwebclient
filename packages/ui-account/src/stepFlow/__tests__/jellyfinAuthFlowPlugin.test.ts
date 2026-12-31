import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  JELLYFIN_AUTH_METHOD,
  JELLYFIN_AUTH_METHODS,
  JELLYFIN_AUTH_PLUGIN_ID,
  JELLYFIN_AUTH_STEP_ID,
  JELLYFIN_AUTH_STEP_IDS,
  createJellyfinAuthFlowPlugin,
  isJellyfinAuthMethod,
  isJellyfinAuthStepId,
  type JellyfinAuthSession,
} from '@openwebclient/ui-account';

describe('createJellyfinAuthFlowPlugin', () => {
  it('freezes JELLYFIN_AUTH_METHOD and JELLYFIN_AUTH_STEP_ID with runtime guards', () => {
    assert.equal(Object.isFrozen(JELLYFIN_AUTH_METHOD), true);
    assert.equal(Object.isFrozen(JELLYFIN_AUTH_METHODS), true);
    assert.deepEqual(JELLYFIN_AUTH_METHODS, ['password', 'quick-connect']);
    for (const method of JELLYFIN_AUTH_METHODS) assert.equal(isJellyfinAuthMethod(method), true);
    assert.equal(isJellyfinAuthMethod('oauth'), false);

    assert.equal(Object.isFrozen(JELLYFIN_AUTH_STEP_ID), true);
    assert.equal(Object.isFrozen(JELLYFIN_AUTH_STEP_IDS), true);
    assert.deepEqual(JELLYFIN_AUTH_STEP_IDS, ['server', 'method', 'authenticate']);
    for (const stepId of JELLYFIN_AUTH_STEP_IDS) assert.equal(isJellyfinAuthStepId(stepId), true);
    assert.equal(isJellyfinAuthStepId('unknown'), false);
    assert.equal(JELLYFIN_AUTH_PLUGIN_ID, 'jellyfin-auth');
  });

  it('auto-skips Step 2 when probe returns 1 auth method and completes hydration on Step 3', async () => {
    const sessions: JellyfinAuthSession[] = [];
    const plugin = createJellyfinAuthFlowPlugin({
      defaultServerUrl: 'https://jf.local',
      probeServer: () => ({ ok: true, serverName: 'Living Room JF', authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD] }),
      authenticatePassword: ({ serverUrl, username }) => ({
        ok: true,
        session: { serverUrl, serverName: 'Living Room JF', user: { id: 'u1', name: username }, accessToken: 'tok-1' },
      }),
      onAuthenticated: (s) => { sessions.push(s); },
    });

    const ctx = plugin.initialContext!();
    const s1 = await plugin.steps[0]!.validateAndAdvance({ serverUrl: 'https://jf.local' }, ctx);
    assert.equal(s1.ok, true);
    assert.equal(plugin.steps[1]!.shouldSkip?.(ctx), true);

    const s3 = await plugin.steps[2]!.validateAndAdvance({ username: 'alice', password: 'pw' }, ctx);
    assert.equal(s3.ok, true);
    await plugin.onComplete?.(ctx);
    assert.equal(sessions[0]?.accessToken, 'tok-1');
  });

  it('shows Step 2 when both Password and Quick Connect are supported and blocks failed probe', async () => {
    const plugin = createJellyfinAuthFlowPlugin({
      probeServer: (url) =>
        url.includes('down')
          ? { ok: false, error: 'Server unreachable' }
          : { ok: true, serverName: 'Home JF', authMethods: [JELLYFIN_AUTH_METHOD.PASSWORD, JELLYFIN_AUTH_METHOD.QUICK_CONNECT] },
      authenticatePassword: () => ({ ok: false, error: 'Invalid credentials' }),
      authenticateQuickConnect: ({ serverUrl }) => ({
        ok: true,
        session: { serverUrl, serverName: 'Home JF', user: { id: 'u2', name: 'bob' }, accessToken: 'qc-tok' },
      }),
      onAuthenticated: () => {},
    });

    const ctx = plugin.initialContext!();
    const bad = await plugin.steps[0]!.validateAndAdvance({ serverUrl: 'https://down.local' }, ctx);
    assert.deepEqual(bad, { ok: false, error: 'Server unreachable' });

    const good = await plugin.steps[0]!.validateAndAdvance({ serverUrl: 'https://home.local' }, ctx);
    assert.equal(good.ok, true);
    assert.equal(plugin.steps[1]!.shouldSkip?.(ctx), false);

    const m = await plugin.steps[1]!.validateAndAdvance({ method: JELLYFIN_AUTH_METHOD.QUICK_CONNECT }, ctx);
    assert.equal(m.ok, true);
    const qc = await plugin.steps[2]!.validateAndAdvance({}, ctx);
    assert.equal(qc.ok, true);
  });
});
