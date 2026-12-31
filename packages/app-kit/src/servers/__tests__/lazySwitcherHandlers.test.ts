import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { handleServerAuthEvent, type AuthenticatedServerPayload, type SwitcherHostState } from '../lazySwitcherHandlers.ts';

const createStubEntry = (overrides: {
  readonly signInResult?: { ok: boolean; user?: { id: string; name?: string }; accessToken?: string | null; error?: string };
  readonly pollResult?: { ok: boolean; authenticated: boolean; user?: { id: string; name?: string }; accessToken?: string | null; error?: string };
  readonly onAuthenticated?: (payload: AuthenticatedServerPayload) => Promise<void> | void;
}): SwitcherHostState => ({
  busy: false,
  probing: false,
  feedback: '',
  phase: 'connected',
  errorBanner: null,
  ...(overrides.onAuthenticated ? { onAuthenticated: overrides.onAuthenticated } : {}),
  ctrl: {
    getActiveProfile: () => ({
      id: 'srv-1',
      name: 'Home Jellyfin',
      targetUrl: 'https://jf.local:8096',
      mode: 'direct',
      flavor: 'jellyfin',
    }),
    getAuthState: () => ({ authenticated: false, serverUrl: 'https://jf.local:8096', user: null, quickConnect: null }),
    probeActiveGateway: async () => ({ ok: true, message: 'ok' }),
    selectServer: async () => true,
    removeServer: () => true,
    saveCustomServer: async () => ({ ok: true }),
    signInWithPassword: async () => overrides.signInResult ?? { ok: true, user: { id: 'u-1', name: 'alice' }, accessToken: 'tok-pw' },
    startQuickConnect: async () => ({ ok: true, code: '123456', secret: 'sec-1' }),
    pollQuickConnect: async () => overrides.pollResult ?? { ok: true, authenticated: true, user: { id: 'u-2', name: 'bob' }, accessToken: 'tok-qc' },
  },
});

const makeAuthEvent = (detail: Record<string, unknown>): Event =>
  Object.assign(new Event('sbc-server-auth'), { detail });

describe('lazySwitcherHandlers', () => {
  it('invokes onAuthenticated on successful password sign-in and QuickConnect approval', async () => {
    const payloads: AuthenticatedServerPayload[] = [];
    const pwEntry = createStubEntry({ onAuthenticated: (p) => { payloads.push(p); } });

    handleServerAuthEvent(pwEntry, makeAuthEvent({ mode: 'password', serverUrl: 'https://jf.local:8096', username: 'alice', password: 'pw' }), () => {});
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(payloads.length, 1);
    assert.equal(payloads[0]?.accessToken, 'tok-pw');
    assert.equal(payloads[0]?.serverName, 'Home Jellyfin');
    assert.equal(payloads[0]?.user.id, 'u-1');

    const qcEntry = createStubEntry({ onAuthenticated: (p) => { payloads.push(p); } });
    handleServerAuthEvent(qcEntry, makeAuthEvent({ mode: 'quick-connect-poll', serverUrl: 'https://jf.local:8096', secret: 'sec-1' }), () => {});
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(payloads.length, 2);
    assert.equal(payloads[1]?.accessToken, 'tok-qc');
    assert.equal(payloads[1]?.user.name, 'bob');
  });

  it('does not invoke onAuthenticated when QuickConnect is pending and surfaces errors if onAuthenticated throws', async () => {
    const payloads: AuthenticatedServerPayload[] = [];
    const pendingEntry = createStubEntry({
      pollResult: { ok: true, authenticated: false },
      onAuthenticated: (p) => { payloads.push(p); },
    });

    handleServerAuthEvent(pendingEntry, makeAuthEvent({ mode: 'quick-connect-poll', secret: 'sec-1' }), () => {});
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(payloads.length, 0);

    const failingEntry = createStubEntry({
      onAuthenticated: async () => { throw new Error('Catalog unreachable'); },
    });
    handleServerAuthEvent(failingEntry, makeAuthEvent({ mode: 'password', username: 'alice', password: 'pw' }), () => {});
    await new Promise((r) => setTimeout(r, 10));

    assert.equal(failingEntry.errorBanner?.error.code, 'ERR-NET-001');
    assert.equal(failingEntry.errorBanner?.error.message, 'Catalog unreachable');
  });
});
