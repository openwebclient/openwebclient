import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import {
  createJellyfinAuthAndProfiles,
  type JellyfinAdapterState,
} from '#jellyfin/authAndProfiles';

describe('createJellyfinAuthAndProfiles', () => {
  it('should authenticate via password and QuickConnect, manage profile projection, and reject profile removal', async () => {
    let pollCount = 0;
    const calls: string[] = [];
    const state: JellyfinAdapterState = { accessToken: null, userId: null, currentUser: null };

    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      fetchImpl: async (url) => {
        const parsed = new URL(url);
        calls.push(parsed.pathname);
        let payload: unknown = {};
        if (parsed.pathname === '/System/Info/Public') payload = { ServerName: 'JF-Lab' };
        else if (parsed.pathname === '/Users/AuthenticateByName') {
          payload = { AccessToken: 'tok-pw', User: { Id: 'u-1', Name: 'Admin', Policy: { IsAdministrator: true } } };
        } else if (parsed.pathname === '/QuickConnect/Initiate') {
          payload = { Code: '111222', Secret: 'sec-1' };
        } else if (parsed.pathname === '/QuickConnect/Connect') {
          pollCount += 1;
          payload = { Authenticated: pollCount > 1 };
        } else if (parsed.pathname === '/Users/AuthenticateWithQuickConnect') {
          payload = { AccessToken: 'tok-qc', User: { Id: 'u-2', Name: 'TV User', Policy: { IsAdministrator: false } } };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => payload,
        };
      },
    });

    const jf = createJellyfinAuthAndProfiles({ request, state, origin: 'https://jf.local' });
    assert.deepEqual(await jf.auth.discoverServer(), { ServerName: 'JF-Lab' });

    const pw = await jf.auth.signInWithPassword({ username: 'admin', password: 'secret' });
    assert.equal(pw.user.isAdmin, true);

    const profiles = await jf.profiles.list();
    assert.equal(profiles[0]?.id, 'u-1');
    assert.deepEqual(await jf.profiles.select('u-1'), { activeProfileId: 'u-1' });
    assert.deepEqual(await jf.profiles.upsert({ id: 'u-1', name: 'Admin' }), { id: 'u-1', name: 'Admin' });
    await assert.rejects(() => jf.profiles.remove('u-1'), /server accounts/i);

    const qc = await jf.auth.initiateQuickConnect();
    assert.equal(qc.code, '111222');
    assert.equal((await jf.auth.pollQuickConnect(qc.secret)).authenticated, false);
    const qcPending = await jf.auth.pollQuickConnect(qc.secret, { autoAuthenticate: false });
    assert.equal(qcPending.authenticated, true);
    assert.equal(qcPending.secret, 'sec-1');
    const qcAuthed = await jf.auth.authenticateWithQuickConnect(qc.secret);
    assert.equal(qcAuthed.authenticated, true);
    assert.equal(qcAuthed.accessToken, 'tok-qc');

    await jf.auth.signOut();
    assert.equal(jf.auth.getSession().authenticated, false);
    assert.ok(calls.includes('/Sessions/Logout'));
  });
});
