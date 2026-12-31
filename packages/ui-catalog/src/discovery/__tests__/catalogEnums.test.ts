import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CATALOG_AUDIO_FILTER,
  CATALOG_AUDIO_FILTERS,
  CATALOG_EVENT,
  CATALOG_MEDIA_TYPE_FILTERS,
  CATALOG_SEASON_FILTERS,
  CATALOG_SORT_ORDERS,
  CONTENT_DETAILS_KINDS,
  DETAILS_BUSY_ACTIONS,
  HERO_BUSY_ACTIONS,
  HERO_OBSERVED_ATTR,
  isCatalogAudioFilter,
  isCatalogMediaTypeFilter,
  isCatalogSeasonFilter,
  isCatalogSortOrder,
  isContentDetailsKind,
  isDetailsBusyAction,
  isHeroBusyAction,
  isMusicHubTab,
  MUSIC_HUB_TABS,
} from '../catalogEnums.ts';

describe('catalogEnums', () => {
  it('freezes filter enums and validates guards', () => {
    assert.equal(Object.isFrozen(CATALOG_AUDIO_FILTER), true);
    assert.deepEqual(CATALOG_AUDIO_FILTERS, ['all', 'sub', 'dub']);
    assert.equal(isCatalogAudioFilter('sub'), true);
    assert.equal(isCatalogAudioFilter('raw'), false);

    assert.deepEqual(CATALOG_MEDIA_TYPE_FILTERS, ['all', 'series', 'movie', 'music']);
    assert.equal(isCatalogMediaTypeFilter('series'), true);
    assert.equal(isCatalogMediaTypeFilter('book'), false);

    assert.deepEqual(CATALOG_SEASON_FILTERS, ['all', 'winter', 'spring', 'summer', 'fall']);
    assert.equal(isCatalogSeasonFilter('winter'), true);
    assert.equal(isCatalogSeasonFilter('monsoon'), false);

    assert.deepEqual(CATALOG_SORT_ORDERS, ['popular', 'newest', 'alphabetical']);
    assert.equal(isCatalogSortOrder('newest'), true);
    assert.equal(isCatalogSortOrder('random'), false);
  });

  it('freezes details, hero, music, and protocol constants', () => {
    assert.deepEqual(CONTENT_DETAILS_KINDS, ['movie', 'series', 'live', 'collection', 'audio']);
    assert.equal(isContentDetailsKind('collection'), true);
    assert.equal(isContentDetailsKind('unknown'), false);

    assert.deepEqual(HERO_BUSY_ACTIONS, ['play', 'watchlist']);
    assert.equal(isHeroBusyAction('play'), true);
    assert.equal(isHeroBusyAction('download'), false);

    assert.deepEqual(DETAILS_BUSY_ACTIONS, ['play', 'watchlist', 'download']);
    assert.equal(isDetailsBusyAction('download'), true);
    assert.equal(isDetailsBusyAction('share'), false);

    assert.deepEqual(MUSIC_HUB_TABS, ['tracks', 'lyrics', 'chapters']);
    assert.equal(isMusicHubTab('lyrics'), true);
    assert.equal(isMusicHubTab('queue'), false);

    assert.equal(Object.isFrozen(CATALOG_EVENT), true);
    assert.equal(Object.isFrozen(HERO_OBSERVED_ATTR), true);
    assert.equal(CATALOG_EVENT.FILTER, 'sbc-catalog-filter');
    assert.equal(HERO_OBSERVED_ATTR.PREVIEW_URL, 'preview-url');
  });
});
