import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJellyfinBackendAdapter } from '#jellyfin/index';

const liveUrl = process.env['JELLYFIN_TEST_URL']?.trim() || '';
const liveUsername = process.env['JELLYFIN_TEST_USERNAME']?.trim() || '';
const livePassword = process.env['JELLYFIN_TEST_PASSWORD'] || '';
const liveApiKey = process.env['JELLYFIN_TEST_API_KEY']?.trim() || '';

describe('Jellyfin opt-in live server acceptance smoke', { skip: !liveUrl }, () => {
  it('should reach /System/Info/Public, expose L0 capabilities, and optionally authenticate', async () => {
    const adapter = createJellyfinBackendAdapter({ serverUrl: liveUrl });
    const caps = adapter.describeL0Capabilities();
    assert.equal(caps.providerId, 'jellyfin');
    assert.equal(caps.capabilities.quickConnect, true);

    const publicInfo = await adapter.auth.discoverServer();
    assert.ok(publicInfo && typeof publicInfo === 'object');
    assert.equal(typeof Reflect.get(publicInfo, 'ServerName'), 'string');

    if (liveUsername) {
      const auth = await adapter.auth.signInWithPassword({
        username: liveUsername,
        password: livePassword,
      });
      assert.equal(auth.authenticated, true);
      const libs = await adapter.catalog.getLibraries();
      assert.ok(Array.isArray(libs));
      await adapter.auth.signOut();
    } else if (liveApiKey) {
      const res = await fetch(`${liveUrl.replace(/\/+$/, '')}/System/Info`, {
        headers: { 'X-Emby-Token': liveApiKey },
      });
      assert.equal(res.ok, true);
    }
  });
});
