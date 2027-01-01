import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ADMIN_INGEST_CAPABILITY,
  LIVE_BROADCAST_CAPABILITY,
  VOD_LIBRARY_CAPABILITY,
  getL1Extension,
  hasL1Capability,
} from '@openwebclient/backend-contract/l1';
import type { FetchLike } from '@openwebclient/transport/http';
import { createStreamingOttBackendAdapter } from '#ott/index';

const createOttL1MockFetch = (): FetchLike => async (url, init) => {
  const parsed = new URL(url);
  const method = init?.method ?? 'GET';
  let payload: unknown = { ok: true };

  if (parsed.pathname === '/content/v2/cms/objects/series-1') {
    payload = { id: 'series-1', title: 'Cloud Horizon', kind: 'SERIES', year: 2026 };
  } else if (parsed.pathname === '/content/v2/cms/series/series-1/seasons') {
    payload = { items: [{ id: 's-1', seasonNumber: 1, title: 'Season 1', episodeCount: 1 }] };
  } else if (parsed.pathname.endsWith('/episodes')) {
    payload = { items: [{ id: 'ep-1', title: 'Pilot', kind: 'EPISODE', durationSec: 1800, resumeSec: 120 }] };
  } else if (parsed.pathname === '/playback/v2/series-1/trickplay') {
    payload = { interval_ms: 10000, width: 320, height: 180, columns: 5, rows: 5, sprite_urls: ['https://cdn.ott/tp.jpg'] };
  } else if (parsed.pathname === '/playback/v2/series-1/play') {
    payload = { url: 'https://cdn.ott/series-1.mpd', skip_segments: [{ type: 'intro', startSec: 0, endSec: 30 }] };
  } else if (parsed.pathname === '/content/v2/live/channels') {
    payload = { items: [{ id: 'ch-1', title: 'News 24', kind: 'LIVE', number: '24', streamUrl: 'https://cdn.ott/ch1.m3u8' }] };
  } else if (parsed.pathname === '/content/v2/live/schedule') {
    payload = { programs: [{ id: 'epg-1', channelId: 'ch-1', title: 'Morning Brief', startAt: '2026-01-01T08:00:00Z', endAt: '2026-01-01T09:00:00Z' }] };
  } else if (parsed.pathname === '/content/v2/live/dvr/timers' && method === 'GET') {
    payload = { timers: [{ id: 'timer-1', channelId: 'ch-1', title: 'Morning Brief', status: 'scheduled', startAt: '2026-01-01T08:00:00Z', endAt: '2026-01-01T09:00:00Z' }] };
  } else if (parsed.pathname === '/content/v2/live/dvr/timers' && method === 'POST') {
    payload = { id: 'timer-2', status: 'scheduled' };
  } else if (parsed.pathname === '/ingest/v1/uploads/multipart/init') {
    payload = { uploadId: 'up-1', objectKey: 'media/up-1.mp4', partSizeBytes: 5242880, totalParts: 2, expiresAt: '2026-01-02T00:00:00Z' };
  } else if (parsed.pathname === '/ingest/v1/uploads/multipart/up-1/parts/1/sign') {
    payload = { uploadId: 'up-1', partNumber: 1, signedUrl: 'https://s3.ott/part-1', expiresAt: '2026-01-02T00:00:00Z' };
  } else if (parsed.pathname === '/ingest/v1/uploads/multipart/up-1/complete') {
    payload = { uploadId: 'up-1', objectKey: 'media/up-1.mp4', assetId: 'asset-1', status: 'completed' };
  } else if (parsed.pathname === '/ingest/v1/uploads/multipart/up-1/abort') {
    payload = { uploadId: 'up-1', aborted: true };
  } else if (parsed.pathname === '/admin/v1/tasks') {
    payload = { tasks: [{ id: 'task-1', name: 'Transcode', state: 'idle' }] };
  } else if (parsed.pathname === '/admin/v1/tasks/task-1/run') {
    payload = { id: 'task-1', name: 'Transcode', state: 'running' };
  } else if (parsed.pathname === '/admin/v1/library/scan') {
    payload = { libraryId: null, scanId: 'scan-1', queued: true };
  }

  return {
    ok: true,
    status: 200,
    headers: { get: () => 'application/json' },
    json: async () => payload,
  };
};

describe('OTT L1 extensions (VodLibrary, LiveBroadcast, AdminIngestStorage) (#182)', () => {
  it('exposes valid L1VodLibrary, L1LiveBroadcast, and L1AdminIngestStorage slices', async () => {
    const adapter = createStreamingOttBackendAdapter({
      envTier: 'dev',
      fetchImpl: createOttL1MockFetch(),
    });

    assert.equal(hasL1Capability(adapter, VOD_LIBRARY_CAPABILITY), true);
    assert.equal(hasL1Capability(adapter, LIVE_BROADCAST_CAPABILITY), true);
    assert.equal(hasL1Capability(adapter, ADMIN_INGEST_CAPABILITY), true);

    const vod = getL1Extension(adapter, VOD_LIBRARY_CAPABILITY);
    assert.ok(vod);
    assert.equal((await vod.getSeries('series-1'))?.title, 'Cloud Horizon');
    assert.equal((await vod.getSeasons('series-1')).length, 1);
    assert.equal((await vod.getEpisodes('series-1', 's-1')).length, 1);
    assert.equal((await vod.getTrickplay('series-1'))?.spriteUrls[0], 'https://cdn.ott/tp.jpg');
    assert.equal((await vod.getMediaSegments('series-1')).length, 1);
    assert.equal((await vod.getPlayState('series-1')).itemId, 'series-1');
    assert.equal((await vod.updatePlayState('series-1', { positionSec: 45, played: true, isFavorite: true })).played, true);

    const live = getL1Extension(adapter, LIVE_BROADCAST_CAPABILITY);
    assert.ok(live);
    assert.equal((await live.listChannels()).length, 1);
    assert.equal((await live.getEpgPrograms({ channelId: 'ch-1' })).length, 1);
    assert.equal((await live.listDvrTimers()).length, 1);
    assert.equal((await live.scheduleDvrTimer({ channelId: 'ch-1', title: 'Rec', startAt: '2026-01-01T10:00:00Z', endAt: '2026-01-01T11:00:00Z' })).id, 'timer-2');
    assert.equal((await live.cancelDvrTimer('timer-2')).cancelled, true);

    const admin = getL1Extension(adapter, ADMIN_INGEST_CAPABILITY);
    assert.ok(admin);
    assert.equal((await admin.initMultipartUpload({ filename: 'f.mp4', contentType: 'video/mp4', sizeBytes: 100 })).uploadId, 'up-1');
    assert.equal((await admin.signMultipartPart({ uploadId: 'up-1', partNumber: 1 })).partNumber, 1);
    assert.equal((await admin.completeMultipartUpload({ uploadId: 'up-1', parts: [{ partNumber: 1, etag: 'e1' }] })).assetId, 'asset-1');
    assert.equal((await admin.abortMultipartUpload({ uploadId: 'up-1', reason: 'test' })).aborted, true);
    assert.equal((await admin.listScheduledTasks()).length, 1);
    assert.equal((await admin.triggerScheduledTask('task-1')).state, 'running');
    assert.equal((await admin.triggerLibraryScan()).queued, true);
  });
});
