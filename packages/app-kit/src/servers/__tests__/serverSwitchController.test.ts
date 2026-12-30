import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createServerSwitchController } from '../serverSwitchController.ts';

describe('app-kit/servers/serverSwitchController', () => {
  it('validates custom servers, switches flavors with callbacks, and reports summary', async () => {
    const notifications: string[] = [];
    const flavors: string[] = [];
    let stateChanges = 0;

    const controller = createServerSwitchController({
      storageKey: 'test:ctrl:v1',
      storage: null,
      protectedServerIds: ['jf'],
      defaultServers: [
        { id: 'jf', name: 'Jellyfin', targetUrl: 'https://demo.invalid/jf', mode: 'direct', flavor: 'jellyfin' },
      ],
      onNotify: (msg) => { notifications.push(msg); },
      onFlavorSwitch: (flavor) => { flavors.push(flavor); },
      onStateChange: () => { stateChanges += 1; },
    });

    assert.equal(controller.getSummary(), 'Jellyfin (direct)');
    const invalid = await controller.saveCustomServer({ name: 'Bad', targetUrl: 'not-a-url', flavor: 'ott' });
    assert.equal(invalid.ok, false);

    const saved = await controller.saveCustomServer({ name: 'OTT', targetUrl: 'https://ott.invalid', flavor: 'ott' });
    assert.equal(saved.ok, true);
    assert.deepEqual(flavors, ['ott']);
    assert.ok(notifications.length >= 1);
    assert.ok(stateChanges >= 1);
  });

  it('signs in with password and QuickConnect via Jellyfin auth adapter and surfaces errors', async () => {
    const requests: string[] = [];
    const fakeFetch = async (url: string) => {
      requests.push(url);
      if (url.endsWith('/Users/AuthenticateByName')) {
        return new Response(JSON.stringify({
          AccessToken: 'tok-123',
          User: { Id: 'u-1', Name: 'Alice', Policy: { IsAdministrator: true } },
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (url.endsWith('/QuickConnect/Initiate')) {
        return new Response(JSON.stringify({ Code: '445566', Secret: 'qc-sec', Authenticated: false }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.includes('/QuickConnect/Connect')) {
        return new Response(JSON.stringify({ Authenticated: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.endsWith('/Users/AuthenticateWithQuickConnect')) {
        return new Response(JSON.stringify({
          AccessToken: 'tok-qc',
          User: { Id: 'u-2', Name: 'Bob' },
        }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response('Not Found', { status: 404 });
    };

    const controller = createServerSwitchController({
      storageKey: 'test:ctrl:auth:v1',
      storage: null,
      defaultServers: [
        { id: 'jf', name: 'Jellyfin', targetUrl: 'https://jf.example.com', mode: 'direct', flavor: 'jellyfin' },
      ],
      fetchImpl: fakeFetch,
    });

    const bad = await controller.signInWithPassword({ serverUrl: 'bad-url', username: 'alice', password: 'pw' });
    assert.equal(bad.ok, false);
    assert.ok(bad.error);

    const ok = await controller.signInWithPassword({ username: 'alice', password: 'pw' });
    assert.equal(ok.ok, true);
    assert.equal(ok.user?.name, 'Alice');
    assert.equal(controller.getAuthState().authenticated, true);

    const qcStart = await controller.startQuickConnect();
    assert.equal(qcStart.ok, true);
    assert.equal(qcStart.code, '445566');
    assert.equal(controller.getAuthState().quickConnect?.secret, 'qc-sec');

    const qcPoll = await controller.pollQuickConnect({ secret: 'qc-sec' });
    assert.equal(qcPoll.ok, true);
    assert.equal(qcPoll.authenticated, true);
    assert.equal(qcPoll.user?.name, 'Bob');
    assert.equal(requests.length, 4);
  });
});
