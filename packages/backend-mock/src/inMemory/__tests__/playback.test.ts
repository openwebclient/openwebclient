import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeMediaItem } from '@openwebclient/backend-contract/contract';
import { TRACK_SWITCH_MODE } from '@openwebclient/data-types/backend';
import type { InMemoryStore } from '#mock/inMemory/authAndProfiles';
import { createInMemoryPlayback } from '#mock/inMemory/playback';

describe('createInMemoryPlayback', () => {
  it('should resolve VOD, live, and transcode playback info and update watchHistory on progress', async () => {
    const store: InMemoryStore = {
      isJellyfin: true,
      catalogItems: [
        normalizeMediaItem({ id: 'vod-1', title: 'Movie', kind: 'MOVIE', durationSec: 300 }),
      ],
      liveChannels: [
        normalizeMediaItem({ id: 'ch-1', title: 'Live', kind: 'LIVE', isLive: true }),
      ],
      guidePrograms: [],
      session: { authenticated: true, user: { id: 'u', name: 'U', isAdmin: true }, activeProfileId: 'p' },
      profiles: [],
      watchlistIds: new Set(),
      playedIds: new Set(),
      watchHistory: [],
      ratings: new Map(),
      playlists: [],
      timers: [],
      syncGroups: [],
      remoteSessions: [],
      libraryRefreshCount: 0,
    };

    const playback = createInMemoryPlayback(store);
    const vod = await playback.resolvePlaybackInfo('vod-1', { lowMemoryMode: true });
    assert.equal(vod.playMethod, 'Transcode');
    assert.equal(vod.audioTrackDescriptors?.[0]?.switchMode, TRACK_SWITCH_MODE.IN_BAND);
    assert.equal(vod.subtitleTrackDescriptors?.[0]?.switchMode, TRACK_SWITCH_MODE.SIDECAR);
    assert.ok(vod.sampleSubtitlesVtt?.includes('WEBVTT'));

    const session = await playback.resolveSession({ itemId: 'vod-1' });
    assert.equal(session.audioTracks[0]?.switchMode, TRACK_SWITCH_MODE.IN_BAND);

    const live = await playback.resolvePlaybackInfo('ch-1');
    assert.deepEqual(live.subtitleTracks, ['off']);
    assert.equal(live.sampleSubtitlesVtt, undefined);

    await playback.reportProgress({ itemId: 'vod-1', positionSec: 120 });
    await playback.reportProgress({ itemId: 'vod-1', positionSec: 240 });
    assert.equal(store.watchHistory[0]?.resumeSec, 240);
    assert.deepEqual(await playback.stopPlayback({ itemId: 'vod-1', positionSec: 240 }), {
      stopped: true,
      itemId: 'vod-1',
      positionSec: 240,
    });
  });
});
