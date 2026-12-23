import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildLoadTestCatalog,
  createInMemoryBackendAdapter,
  DEFAULT_SEED_ITEMS,
  OPEN_COMICS_AND_MANGA_LIBRARY,
  OPEN_REFERENCE_STREAM_CATALOG,
} from '../index.ts';

describe('Full-Length Comics Library & Authentic 1:1 Stream-Unique Media Catalog', () => {
  it('should provide 6 full-length comic & manga volumes (132 total pages) across RTL and LTR directions', () => {
    assert.equal(OPEN_COMICS_AND_MANGA_LIBRARY.length, 6);

    let totalPages = 0;
    const directions = new Set<string>();

    for (const vol of OPEN_COMICS_AND_MANGA_LIBRARY) {
      assert.ok(vol.pages.length >= 20, `${vol.id} must have >= 20 pages, got ${vol.pages.length}`);
      directions.add(vol.readingDirection);
      totalPages += vol.pages.length;
    }

    assert.equal(totalPages, 132);
    assert.deepEqual([...directions].sort(), ['ltr', 'rtl']);
  });

  it('should seed >= 25 authentic titles with 100% unique stream URLs across 9+ rails and honestly scale load-test clones', async () => {
    assert.ok(DEFAULT_SEED_ITEMS.length >= 25, `Expected >= 25 unique titles, got ${DEFAULT_SEED_ITEMS.length}`);
    assert.equal(new Set(DEFAULT_SEED_ITEMS.map((i) => i.id)).size, DEFAULT_SEED_ITEMS.length);

    const streamUrls = DEFAULT_SEED_ITEMS.map((i) => String(i['streamUrl'] ?? ''));
    assert.equal(
      new Set(streamUrls).size,
      DEFAULT_SEED_ITEMS.length,
      'Every default catalog item must map 1:1 to a unique stream URL matching its metadata',
    );

    const scaled250 = buildLoadTestCatalog(DEFAULT_SEED_ITEMS, 250);
    assert.equal(scaled250.length, 250);
    assert.equal(new Set(scaled250.map((i) => i.id)).size, 250);
    assert.match(String(scaled250[DEFAULT_SEED_ITEMS.length]?.title), /\[Load-Test Clone #2\]/);

    const backend = createInMemoryBackendAdapter({ flavor: 'jellyfin' });
    const feed = await backend.catalog.getHomeFeed();
    assert.ok(feed.rails.length >= 9, `Expected >= 9 curated home rails, got ${feed.rails.length}`);
    assert.ok(feed.continueWatching.length >= 8, `Expected >= 8 Continue Watching items, got ${feed.continueWatching.length}`);

    const movies = await backend.catalog.browse({ libraryId: 'lib-movies' });
    assert.ok(movies.items.length >= 12, `Expected >= 12 distinct movies in lib-movies, got ${movies.items.length}`);

    // feature-001 (Sintel) must play real Sintel DASH (not Big Buck Bunny) with embedded subtitles
    const sintelPb = await backend.playback.resolvePlaybackInfo('feature-001');
    assert.equal(sintelPb.streamUrl, OPEN_REFERENCE_STREAM_CATALOG.sintel.url);
    assert.equal(sintelPb.sampleSubtitlesVtt, undefined);

    // Live channels must never advertise fake VOD subtitle tracks or sidecar VTT
    const liveDetails = await backend.catalog.getItemDetails('ch-101');
    assert.equal(liveDetails?.isLive, true);
    const livePb = await backend.playback.resolvePlaybackInfo('ch-101');
    assert.deepEqual(livePb.subtitleTracks, ['off']);
    assert.equal(livePb.sampleSubtitlesVtt, undefined);

    // Series episodes must resolve to their own distinct episode streams (not fall back to Sintel)
    const ep2 = await backend.catalog.getItemDetails('ep-202');
    assert.equal(ep2?.id, 'ep-202');
    const ep2Pb = await backend.playback.resolvePlaybackInfo('ep-202');
    assert.equal(ep2Pb.streamUrl, OPEN_REFERENCE_STREAM_CATALOG.supermanMechanicalMonsters.url);
    assert.ok(ep2Pb.sampleSubtitlesVtt?.includes('00:08:00.000'), 'Archival VOD sidecar VTT should span full runtime');
  });
});
