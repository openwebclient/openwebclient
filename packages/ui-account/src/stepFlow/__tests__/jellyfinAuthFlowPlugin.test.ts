import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJellyfinAuthFlowPlugin, type JellyfinAuthSession } from '@openwebclient/ui-account';

describe('createJellyfinAuthFlowPlugin', () => {
  it('auto-skips Step 2 when probe returns 1 auth method and completes hydration on Step 3', async () => {
    const sessions: JellyfinAuthSession[] = [];
    const plugin = createJellyfinAuthFlowPlugin({
      defaultServerUrl: 'https://jf.local',
      probeServer: () => ({ ok: true, serverName: 'Living Room JF', authMethods: ['password'] }),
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
          : { ok: true, serverName: 'Home JF', authMethods: ['password', 'quick-connect'] },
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

    const m = await plugin.steps[1]!.validateAndAdvance({ method: 'quick-connect' }, ctx);
    assert.equal(m.ok, true);
    const qc = await plugin.steps[2]!.validateAndAdvance({}, ctx);
    assert.equal(qc.ok, true);
  });
});
