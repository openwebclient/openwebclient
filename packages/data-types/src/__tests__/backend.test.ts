import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type {
  BackendCapabilities,
  BackendUser,
  HomeFeedResult,
  HttpRequestOptions,
  JsonHttpRequest,
  MediaBackendContract,
  PlaybackInfoResult,
  ProfileRecord,
} from '../backend.ts';

function buildCapabilities(): BackendCapabilities {
  return {
    emailPasswordAuth: true,
    devicePinAuth: false,
    qrPairing: true,
    quickConnect: true,
    multiProfile: true,
    multiLibrary: true,
    directPlayTranscode: true,
    liveTvEpg: false,
    dvrTimers: false,
    syncPlay: false,
    remoteCast: false,
    offlineDownloads: false,
    audioQueue: true,
    collections: true,
    playlists: true,
    concurrentStreamLease: false,
    adBreaks: false,
    markPlayed: true,
    reviewsAndRatings: false,
    serverAdmin: true,
  };
}

describe('data-types/backend', () => {
  it('models BackendUser, ProfileRecord, PlaybackInfoResult, HomeFeedResult, and JsonHttpRequest', async () => {
    const reqOpts: HttpRequestOptions = { query: { limit: 10 }, auth: true, timeoutMs: 3000 };
    const requester: JsonHttpRequest = async <T>(_method: string, _path: string) => ({ ok: true }) as T;
    const response = await requester<{ ok: boolean }>('GET', '/ping', reqOpts);
    assert.equal(response.ok, true);

    const user: BackendUser = { id: 'u-1', name: 'Viewer', isAdmin: false };
    const profile: ProfileRecord = { id: 'p-1', name: 'Kids', maturity: 'PG' };
    const playback: PlaybackInfoResult = {
      itemId: 'm-1',
      streamUrl: 'https://example.invalid/master.m3u8',
      format: 'hls',
      playMethod: 'DirectPlay',
      audioTracks: ['eng'],
      subtitleTracks: ['eng'],
      skipSegments: [{ label: 'Intro', startSec: 0, endSec: 30 }],
      trickplayCues: [],
      adBreaks: [],
    };
    const feed: HomeFeedResult = { hero: null, continueWatching: [], nextUp: [], rails: [] };

    const contract: MediaBackendContract = {
      id: 'in-memory',
      capabilities: buildCapabilities(),
      auth: {},
      profiles: {},
      catalog: {},
      userData: {},
      playback: {},
      liveTv: {},
      syncPlay: {},
      sessions: {},
      downloads: {},
      admin: {},
    };

    assert.equal(user.isAdmin, false);
    assert.equal(profile.id, 'p-1');
    assert.equal(playback.format, 'hls');
    assert.equal(feed.rails.length, 0);
    assert.equal(contract.capabilities.qrPairing, true);
  });
});
