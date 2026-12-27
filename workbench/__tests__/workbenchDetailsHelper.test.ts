import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SAMPLE_ITEMS, type WorkbenchSampleItem } from '../sampleItems.ts';
import { buildWorkbenchCollectionDetails, buildWorkbenchItemDetails } from '../workbenchDetailsHelper.ts';

describe('workbench/workbenchDetailsHelper', () => {
  it('builds series/live item details and filtered collection details with breadcrumbs', () => {
    const seriesItem: WorkbenchSampleItem = {
      id: 'series-1',
      title: 'Clockwork Chronicles',
      kind: 'ANIME SERIES',
      category: 'anime',
      rating: 'TV-14',
      year: 2026,
      durationSec: 1440,
      durationLabel: '24m',
      streamUrl: 'https://cdn.example.com/a.mpd',
      streamFormat: 'dash',
      synopsis: 'Time-travel adventure.',
    };
    const seriesDetails = buildWorkbenchItemDetails(seriesItem, true);
    assert.equal(seriesDetails.contentKind, 'series');
    assert.equal(seriesDetails.inWatchlist, true);
    assert.equal(seriesDetails.episodes?.length, 3);

    const liveItem: WorkbenchSampleItem = {
      ...seriesItem,
      id: 'live-1',
      kind: 'LIVE',
      category: 'live',
      isLive: true,
    };
    const liveDetails = buildWorkbenchItemDetails(liveItem, false);
    assert.equal(liveDetails.contentKind, 'live');
    assert.equal(liveDetails.liveSchedule?.length, 3);

    const collection = buildWorkbenchCollectionDetails('all', SAMPLE_ITEMS);
    assert.equal(collection.contentKind, 'collection');
    assert.equal(collection.collectionItems?.length, SAMPLE_ITEMS.length);
  });

  it('uses backend seasons/episodes when present and applies the requested active season', () => {
    const series = SAMPLE_ITEMS.find((entry) => entry.id === 'series-002');
    assert.ok(series);
    const details = buildWorkbenchItemDetails(series, false);
    assert.equal(details.activeSeasonId, 's-201');
    assert.equal(details.seasons?.[0]?.title, 'Golden Age Shorts (1941–1942)');
    assert.equal(details.episodes?.length, 4);
    assert.equal(details.episodes?.[0]?.seasonId, 's-201');

    const twoSeasonItem: WorkbenchSampleItem = {
      ...series,
      id: 'series-multi',
      seasons: [
        { id: 'season-1', title: 'Season 1' },
        { id: 'season-2', title: 'Season 2' },
      ],
      episodes: [
        { id: 'ep-1', seasonId: 'season-1', title: 'One', streamUrl: 'https://cdn.example.com/1.mp4' },
        { id: 'ep-2', seasonId: 'season-2', title: 'Two', streamUrl: 'https://cdn.example.com/2.mp4' },
      ],
    };
    const multi = buildWorkbenchItemDetails(twoSeasonItem, false, 'season-2');
    assert.equal(multi.activeSeasonId, 'season-2');
    assert.equal(multi.seasons?.length, 2);
    const fallback = buildWorkbenchItemDetails(twoSeasonItem, false, 'missing-season');
    assert.equal(fallback.activeSeasonId, 'season-1');
  });
});
