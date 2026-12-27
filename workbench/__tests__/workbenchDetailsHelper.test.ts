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
});
