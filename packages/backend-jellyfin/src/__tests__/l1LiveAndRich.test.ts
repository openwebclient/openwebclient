import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { isLiveBroadcastExtension, isRichMediaExtension } from '@openwebclient/backend-contract/l1';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinLiveBroadcastL1 } from '#jellyfin/l0l1/liveBroadcastL1';
import { createJellyfinRichMediaL1 } from '#jellyfin/l0l1/richMediaL1';
import { createJellyfinLiveTv } from '#jellyfin/domains/liveBroadcast';
import { createJellyfinRichMedia } from '#jellyfin/domains/richMedia';
import { createJellyfinUserData } from '#jellyfin/userData';

describe('L1 LiveBroadcast & RichMedia extensions', () => {
  it('should satisfy LiveBroadcastExtension and RichMediaExtension runtime guards', async () => {
    const state: JellyfinAdapterState = { accessToken: 'tok-l1', userId: 'u-1', currentUser: null };
    const request = createJsonHttpClient({
      origin: 'https://jf.example.invalid',
      fetchImpl: async (url) => {
        const parsed = new URL(url);
        let payload: unknown = { Items: [] };
        if (parsed.pathname === '/LiveTv/Channels') payload = { Items: [{ Id: 'ch-1', Name: 'Channel One' }] };
        else if (parsed.pathname === '/LiveTv/Programs') payload = { Items: [{ Id: 'p-1', Name: 'Show', ChannelId: 'ch-1', StartDate: '2026-01-01T00:00:00Z', EndDate: '2026-01-01T01:00:00Z' }] };
        else if (parsed.pathname === '/LiveTv/Timers') payload = { Items: [{ Id: 't-1', ChannelId: 'ch-1', Name: 'Show', StartDate: '2026-01-01T00:00:00Z', EndDate: '2026-01-01T01:00:00Z' }] };
        else if (parsed.pathname === '/Users/u-1/Items') {
          const types = parsed.searchParams.get('IncludeItemTypes');
          if (types === 'MusicAlbum') payload = { Items: [{ Id: 'alb-1', Name: 'Discovery', AlbumArtist: 'Daft' }] };
          else if (types === 'Playlist') payload = { Items: [{ Id: 'pl-1', Name: 'Mix' }] };
          else if (types === 'Book') payload = { Items: [{ Id: 'bk-1', Name: 'Book 1' }] };
          else if (types === 'Photo') payload = { Items: [{ Id: 'ph-1', Name: 'Photo 1' }] };
        }
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => payload };
      },
    });

    const liveTv = createJellyfinLiveTv({ request, state, origin: 'https://jf.example.invalid' });
    const liveL1 = createJellyfinLiveBroadcastL1(liveTv);
    assert.equal(isLiveBroadcastExtension(liveL1), true);
    assert.equal((await liveL1.listChannels()).length, 1);
    assert.equal((await liveL1.getEpgPrograms({ channelId: 'ch-1' })).length, 1);
    assert.equal((await liveL1.listDvrTimers()).length, 1);
    assert.equal((await liveL1.scheduleDvrTimer({ channelId: 'ch-1', title: 'Rec', startAt: '2026-01-01T00:00:00Z', endAt: '2026-01-01T01:00:00Z' })).status, 'scheduled');
    assert.deepEqual(await liveL1.cancelDvrTimer('t-1'), { cancelled: true, timerId: 't-1' });

    const userData = createJellyfinUserData({ request, state, origin: 'https://jf.example.invalid' });
    const richMedia = createJellyfinRichMedia({ request, state, origin: 'https://jf.example.invalid' });
    const richL1 = createJellyfinRichMediaL1({ request, state, origin: 'https://jf.example.invalid', userData, richMedia });
    assert.equal(isRichMediaExtension(richL1), true);
    assert.equal((await richL1.listMusicAlbums()).length, 1);
    assert.equal((await richL1.listPlaylists()).length, 1);
    assert.equal((await richL1.getBook('bk-1'))?.id, 'bk-1');
    assert.equal((await richL1.getComicArchive('bk-1'))?.format, 'cbz');
    assert.equal((await richL1.listPhotos()).length, 1);
  });
});
