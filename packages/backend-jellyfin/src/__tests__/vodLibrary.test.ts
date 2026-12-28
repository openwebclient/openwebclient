import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { isVodLibraryExtension } from '@openwebclient/backend-contract/l1';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinCatalog } from '#jellyfin/catalog';
import { createJellyfinPlayback } from '#jellyfin/playback';
import { createJellyfinUserData } from '#jellyfin/userData';
import { createJellyfinVodLibraryExtension } from '#jellyfin/l0l1/vodLibrary';

describe('createJellyfinVodLibraryExtension', () => {
  it('should satisfy L1 VodLibraryExtension contract over Jellyfin catalog, playback, and userData', async () => {
    const state: JellyfinAdapterState = { accessToken: 'tok-vod', userId: 'u-1', currentUser: null };
    const request = createJsonHttpClient({
      origin: 'https://jf.example.invalid',
      fetchImpl: async (url) => {
        const parsed = new URL(url);
        let payload: unknown = {};
        if (parsed.pathname === '/Users/u-1/Items/series-1') {
          payload = { Id: 'series-1', Name: 'Space Saga', Type: 'Series', ProductionYear: 2024, Overview: 'Epic' };
        } else if (parsed.pathname === '/Shows/series-1/Seasons') {
          payload = { Items: [{ Id: 's-1', Name: 'Season 1', ParentIndexNumber: 1 }] };
        } else if (parsed.pathname === '/Shows/series-1/Episodes') {
          payload = { Items: [{ Id: 'ep-1', Name: 'Pilot', IndexNumber: 1, RunTimeTicks: 12_000_000_000, UserData: { PlaybackPositionTicks: 600_000_000, Played: false, IsFavorite: true } }] };
        } else if (parsed.pathname === '/Users/u-1/Items/ep-1') {
          if (parsed.searchParams.get('Fields') === 'Trickplay') {
            payload = { Trickplay: { 'ms-1': { '320': { Width: 320, Height: 180, TileWidth: 5, TileHeight: 5, ThumbnailCount: 3, Interval: 10000 } } } };
          } else {
            payload = { Id: 'ep-1', Name: 'Pilot', RunTimeTicks: 12_000_000_000, UserData: { PlaybackPositionTicks: 600_000_000, Played: false, IsFavorite: true } };
          }
        } else if (parsed.pathname === '/MediaSegments/ep-1') {
          payload = { Items: [{ Id: 'seg-1', Type: 'Intro', StartTicks: 100_000_000, EndTicks: 900_000_000 }] };
        }
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => payload };
      },
    });

    const catalog = createJellyfinCatalog({ request, state, origin: 'https://jf.example.invalid' });
    const playback = createJellyfinPlayback({ request, state, origin: 'https://jf.example.invalid', buildDeviceProfile: () => ({}) });
    const userData = createJellyfinUserData({ request, state, origin: 'https://jf.example.invalid' });
    const vod = createJellyfinVodLibraryExtension({ catalog, playback, userData });

    assert.equal(isVodLibraryExtension(vod), true);
    const series = await vod.getSeries('series-1');
    assert.equal(series?.seasonCount, 1);
    assert.equal(series?.episodeCount, 1);
    assert.equal((await vod.getSeasons('series-1')).length, 1);
    assert.equal((await vod.getEpisodes('series-1', 's-1'))[0]?.episodeNumber, 1);
    assert.equal((await vod.getTrickplay('ep-1'))?.spriteUrls.length, 1);
    assert.equal((await vod.getMediaSegments('ep-1'))[0]?.kind, 'intro');
    assert.equal((await vod.getPlayState('ep-1')).positionSec, 60);

    const updated = await vod.updatePlayState('ep-1', { positionSec: 120, played: true, isFavorite: false });
    assert.equal(updated.played, true);
    assert.equal(updated.positionSec, 120);
  });
});
