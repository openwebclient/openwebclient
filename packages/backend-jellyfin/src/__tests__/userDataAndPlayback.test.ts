import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinUserDataAndPlayback } from '#jellyfin/userDataAndPlayback';

describe('createJellyfinUserDataAndPlayback', () => {
  it('should compose userData and playback slices sharing adapter state', async () => {
    const state: JellyfinAdapterState = { accessToken: 'tok', userId: 'u-1', currentUser: null };
    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ Items: [], PlaySessionId: 'ps-1', MediaSources: [{ Id: 'ms-1', SupportsDirectPlay: true }] }),
      }),
    });

    const composed = createJellyfinUserDataAndPlayback({
      request,
      state,
      origin: 'https://jf.local',
      buildDeviceProfile: () => ({ Name: 'ComposedDevice' }),
    });

    assert.equal(typeof composed.userData.getWatchlist, 'function');
    assert.equal(typeof composed.playback.resolvePlaybackInfo, 'function');
    const info = await composed.playback.resolvePlaybackInfo('ep-1');
    assert.equal(info.playMethod, 'DirectPlay');
  });
});
