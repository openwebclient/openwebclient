import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createJsonHttpClient } from '@openwebclient/backend-contract/httpClient';
import { fetchJellyfinSkipSegments, fetchMediaSegments } from '#jellyfin/skipSegments';

describe('fetchJellyfinSkipSegments', () => {
  it('should normalize native /MediaSegments ticks for Intro, Recap, Outro, Ad, and Preview', async () => {
    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          Items: [
            { Type: 'Intro', StartTicks: 900_000_000, EndTicks: 1_800_000_000 },
            { Type: 'Recap', StartTicks: 0, EndTicks: 300_000_000 },
            { Type: 'Outro', StartTicks: 13_200_000_000, EndTicks: 14_100_000_000 },
          ],
        }),
      }),
    });

    const segments = await fetchJellyfinSkipSegments(request, 'ep-1');
    assert.deepEqual(segments, [
      { label: 'Skip Intro', startSec: 90, endSec: 180 },
      { label: 'Skip Recap', startSec: 0, endSec: 30 },
      { label: 'Skip Credits', startSec: 1320, endSec: 1410 },
    ]);

    const normalized = await fetchMediaSegments(request, 'ep-1');
    assert.equal(normalized[0]?.type, 'intro');
    assert.equal(normalized[1]?.type, 'recap');
    assert.equal(normalized[2]?.type, 'outro');
  });

  it('should fall back to /Episode/{id}/IntroTimestamps when /MediaSegments returns 404', async () => {
    const request = createJsonHttpClient({
      origin: 'https://jf.local',
      maxRetries: 0,
      fetchImpl: async (url) => {
        if (url.includes('/MediaSegments/')) {
          return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
        }
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({ IntroStart: 42.4, IntroEnd: 131.6, CreditsStart: 1380, CreditsEnd: 1450 }),
        };
      },
    });

    const segments = await fetchJellyfinSkipSegments(request, 'ep-legacy');
    assert.deepEqual(segments, [
      { label: 'Skip Intro', startSec: 42, endSec: 132 },
      { label: 'Skip Credits', startSec: 1380, endSec: 1450 },
    ]);
  });
});
