import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import type { JellyfinAdapterState } from '#jellyfin/authAndProfiles';
import { createJellyfinRichMedia } from '#jellyfin/domains/richMedia';

describe('createJellyfinRichMedia', () => {
  it('should handle Music/Audio queue, Books/Comic progress, and Photos/Collections', async () => {
    const state: JellyfinAdapterState = { accessToken: 'tok-rich', userId: 'u-5', currentUser: null };
    const calls: Array<{ method: string; path: string }> = [];

    const request = createJsonHttpClient({
      origin: 'https://jf.example.invalid',
      fetchImpl: async (url, init) => {
        const parsed = new URL(url);
        const method = init?.method || 'GET';
        calls.push({ method, path: parsed.pathname });
        let payload: unknown = { Items: [] };
        if (parsed.pathname === '/Users/u-5/Items') {
          const types = parsed.searchParams.get('IncludeItemTypes');
          if (types === 'Audio') payload = { Items: [{ Id: 'trk-1', Name: 'Track 1', Type: 'Audio' }] };
          else if (types === 'Book') payload = { Items: [{ Id: 'bk-1', Name: 'Dune', Type: 'Book' }] };
          else if (types === 'Photo') payload = { Items: [{ Id: 'ph-1', Name: 'Sunset', Type: 'Photo' }] };
          else if (types === 'BoxSet') payload = { Items: [{ Id: 'col-1', Name: 'Sci-Fi', Type: 'BoxSet' }] };
          else payload = { Items: [{ Id: 'mov-1', Name: 'Arrival', Type: 'Movie' }] };
        } else if (parsed.pathname === '/Items/trk-1/InstantMix') {
          payload = { Items: [{ Id: 'trk-2', Name: 'Track 2', Type: 'Audio' }] };
        } else if (parsed.pathname === '/Users/u-5/Items/bk-1') {
          payload = { Id: 'bk-1', Name: 'Dune', PageCount: 200, UserData: { PlaybackPositionTicks: 500_000, Played: false } };
        }
        return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => payload };
      },
    });

    const rich = createJellyfinRichMedia({ request, state, origin: 'https://jf.example.invalid' });

    const tracks = await rich.audio.listTracks('alb-1');
    assert.equal(tracks.length, 1);
    assert.ok(tracks[0]?.streamUrl.includes('/Audio/trk-1/universal'));
    assert.equal((await rich.audio.getInstantMix('trk-1')).length, 1);

    assert.equal((await rich.books.listBooks()).length, 1);
    const prog = await rich.books.getProgress('bk-1');
    assert.equal(prog.currentPage, 50);
    assert.equal(prog.progressPct, 25);
    assert.equal(prog.completed, false);

    const updated = await rich.books.reportProgress({ itemId: 'bk-1', page: 200, totalPages: 200 });
    assert.equal(updated.completed, true);
    assert.ok(calls.some((c) => c.method === 'POST' && c.path === '/Users/u-5/PlayedItems/bk-1'));

    assert.equal((await rich.photos.listPhotos()).length, 1);
    assert.ok(rich.photos.getPhotoUrl('ph-1').includes('/Items/ph-1/Images/Primary'));

    assert.equal((await rich.collections.listCollections()).length, 1);
    assert.equal((await rich.collections.getItems('col-1')).length, 1);
    assert.deepEqual(await rich.collections.addItems('col-1', ['mov-1']), { collectionId: 'col-1', added: ['mov-1'] });
    assert.deepEqual(await rich.collections.removeItems('col-1', ['mov-1']), { collectionId: 'col-1', removed: ['mov-1'] });
  });
});
