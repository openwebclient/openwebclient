import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runBackendContractConformance } from '@openwebclient/backend-conformance';
import {
  ADMIN_INGEST_CAPABILITY,
  LIVE_BROADCAST_CAPABILITY,
  VOD_LIBRARY_CAPABILITY,
  getL1Extension,
} from '@openwebclient/backend-contract/l1';
import type { FetchLike } from '@openwebclient/transport/http';
import { OTT_ENV_TIERS, createStreamingOttBackendAdapter } from '#ott/index';

const createConformanceMockFetch = (): FetchLike => async (url, init) => {
  const parsed = new URL(url);
  const method = init?.method ?? 'GET';
  const rawItem = { id: 'ott-item-1', title: 'Cloud Feature', kind: 'MOVIE' };
  let payload: unknown = { ok: true };

  if (parsed.pathname === '/content/v2/discover/home_feed') {
    payload = { hero: rawItem, rails: [{ id: 'featured', title: 'Featured', items: [rawItem] }] };
  } else if (parsed.pathname === '/playback/v2/ott-item-1/play') {
    payload = { url: 'https://cdn.ott.example/ott-item-1.mpd', format: 'dash', skip_segments: [{ type: 'intro', startSec: 0, endSec: 20 }] };
  } else if (parsed.pathname === '/content/v2/cms/objects/ott-item-1') {
    payload = rawItem;
  } else if (parsed.pathname === '/content/v2/cms/series/ott-item-1/seasons') {
    payload = { items: [{ id: 's-1', seasonNumber: 1, title: 'Season 1', episodeCount: 1 }] };
  } else if (parsed.pathname.endsWith('/episodes')) {
    payload = { items: [{ id: 'ep-1', title: 'Episode 1', kind: 'EPISODE', durationSec: 1200 }] };
  } else if (parsed.pathname === '/playback/v2/ott-item-1/trickplay') {
    payload = { sprite_urls: ['https://cdn.ott.example/tp-0.jpg'] };
  } else if (parsed.pathname === '/content/v2/live/channels') {
    payload = { items: [{ id: 'ch-1', title: 'OTT Live', kind: 'LIVE', number: '1', streamUrl: 'https://cdn.ott.example/live.m3u8' }] };
  } else if (parsed.pathname === '/content/v2/live/schedule') {
    payload = { programs: [{ id: 'epg-1', channelId: 'ch-1', title: 'Live Show', startAt: '2026-01-01T00:00:00Z', endAt: '2026-01-01T01:00:00Z' }] };
  } else if (parsed.pathname === '/content/v2/live/dvr/timers' && method === 'GET') {
    payload = { timers: [] };
  } else if (parsed.pathname === '/ingest/v1/uploads/multipart/init') {
    payload = { uploadId: 'up-1', objectKey: 'media/up-1.mp4', partSizeBytes: 5242880, totalParts: 1, expiresAt: '2026-01-02T00:00:00Z' };
  } else if (parsed.pathname === '/admin/v1/tasks') {
    payload = { tasks: [{ id: 'task-1', name: 'Ingest', state: 'idle' }] };
  }

  return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => payload };
};

describe('OTT L0 + L1 Conformance across dev/pr/uat/prod (#182)', () => {
  it('passes L0 + L1 (VodLibrary, LiveBroadcast, AdminIngestStorage) conformance in mock mode across all tiers', async () => {
    for (const envTier of Object.values(OTT_ENV_TIERS)) {
      const adapter = createStreamingOttBackendAdapter({ envTier, fetchImpl: createConformanceMockFetch() });
      const report = await runBackendContractConformance(() => adapter, { mode: 'mock', throwOnFailure: true });
      assert.equal(report.ok, true);
      assert.equal(report.passed, 6);
      assert.equal(report.failed, 0);
      assert.ok(adapter.getJwksEndpoint().endsWith('/.well-known/jwks.json'));

      const vod = getL1Extension(adapter, VOD_LIBRARY_CAPABILITY);
      const live = getL1Extension(adapter, LIVE_BROADCAST_CAPABILITY);
      const admin = getL1Extension(adapter, ADMIN_INGEST_CAPABILITY);
      assert.ok(vod && live && admin);
      assert.equal((await vod.getSeries('ott-item-1'))?.id, 'ott-item-1');
      assert.equal((await live.listChannels()).length, 1);
      assert.equal((await admin.listScheduledTasks()).length, 1);
    }
  });

  it('gates live wire conformance behind LIVE_PROVIDERS=1 and passes when enabled', async () => {
    const skipped = await runBackendContractConformance(
      () => createStreamingOttBackendAdapter({ envTier: 'prod', fetchImpl: createConformanceMockFetch() }),
      { mode: 'live', env: {} },
    );
    assert.equal(skipped.skipped, true);
    assert.equal(skipped.ok, true);

    const liveReport = await runBackendContractConformance(
      () => createStreamingOttBackendAdapter({ envTier: 'prod', fetchImpl: createConformanceMockFetch() }),
      { mode: 'live', env: { LIVE_PROVIDERS: '1' }, throwOnFailure: true },
    );
    assert.equal(liveReport.skipped, false);
    assert.equal(liveReport.ok, true);
    assert.equal(liveReport.passed, 6);
  });
});
