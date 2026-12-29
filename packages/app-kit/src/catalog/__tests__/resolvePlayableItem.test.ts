import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveNextPlayableItem, resolvePlayableCatalogItem } from '../resolvePlayableItem.ts';
import type { PlayableCatalogItemLike } from '../resolvePlayableItem.ts';

interface TestCatalogItem extends PlayableCatalogItemLike {
  readonly category?: string;
  readonly rating?: string;
  readonly year?: number;
  readonly posterUrl?: string;
  readonly backdropUrl?: string;
  readonly synopsis?: string;
  readonly hasEmbeddedSubtitles?: boolean;
  readonly skipSegments?: ReadonlyArray<Record<string, unknown>>;
  readonly seasons?: ReadonlyArray<Record<string, unknown>>;
}

const SAMPLE_CATALOG: ReadonlyArray<TestCatalogItem> = [
  {
    id: 'feature-001',
    title: 'Sintel (2010)',
    kind: 'FEATURE',
    category: 'anime',
    rating: 'PG',
    year: 2010,
    durationSec: 888,
    durationLabel: '14m',
    streamUrl: 'https://cdn.invalid/sintel.mp4',
    streamFormat: 'direct',
    synopsis: 'A lone wanderer.',
  },
  {
    id: 'series-002',
    title: 'Fleischer Studios: Superman (1941–1942)',
    kind: 'SERIES',
    category: 'anime',
    rating: 'PG',
    year: 1941,
    durationSec: 620,
    durationLabel: '10m',
    streamUrl: 'https://cdn.invalid/superman-ep1.mp4',
    streamFormat: 'direct',
    posterUrl: 'https://cdn.invalid/fleischer.jpg',
    backdropUrl: 'https://cdn.invalid/fleischer-bg.jpg',
    synopsis: 'Classic animated shorts.',
    hasEmbeddedSubtitles: false,
    skipSegments: [{ id: 'intro', kind: 'intro', startSec: 0, endSec: 30 }],
    seasons: [{ id: 's-201', title: 'Golden Age Shorts', seasonNumber: 1 }],
    episodes: [
      {
        id: 'ep-201',
        seasonId: 's-201',
        title: 'E1: The Mad Scientist (1941)',
        durationSec: 620,
        durationLabel: '10m',
        streamUrl: 'https://cdn.invalid/superman-ep1.mp4',
        streamFormat: 'direct',
      },
      {
        id: 'ep-202',
        seasonId: 's-201',
        title: 'E2: The Mechanical Monsters (1941)',
        durationSec: 615,
        durationLabel: '10m',
        streamUrl: 'https://cdn.invalid/superman-ep2.mp4',
        streamFormat: 'hls',
      },
    ],
  },
];

describe('app-kit/catalog/resolvePlayableItem', () => {
  it('returns top-level items directly and null for unknown or empty ids', () => {
    assert.equal(resolvePlayableCatalogItem(SAMPLE_CATALOG, 'feature-001')?.id, 'feature-001');
    assert.equal(resolvePlayableCatalogItem(SAMPLE_CATALOG, 'missing-id'), null);
    assert.equal(resolvePlayableCatalogItem(SAMPLE_CATALOG, ''), null);
  });

  it('resolves nested series episodes while inheriting parent metadata', () => {
    const resolved = resolvePlayableCatalogItem(SAMPLE_CATALOG, 'ep-201');
    assert.ok(resolved);
    assert.equal(resolved.id, 'ep-201');
    assert.equal(resolved.title, 'Fleischer Studios: Superman (1941–1942) — E1: The Mad Scientist (1941)');
    assert.equal(resolved.kind, 'EPISODE');
    assert.equal(resolved.streamUrl, 'https://cdn.invalid/superman-ep1.mp4');
    assert.equal(resolved.streamFormat, 'direct');
    assert.equal(resolved.durationSec, 620);
    assert.equal(resolved.durationLabel, '10m');
    assert.equal(resolved.isLive, false);
    assert.equal(resolved.category, 'anime');
    assert.equal(resolved.posterUrl, 'https://cdn.invalid/fleischer.jpg');
    assert.ok(Array.isArray(resolved.episodes));
    assert.ok(Array.isArray(resolved.seasons));
  });

  it('resolves fallback episodes for kind="series" without raw episodes and computes upNext', () => {
    const fallbackCatalog: ReadonlyArray<PlayableCatalogItemLike> = [
      {
        id: 'fallback-series',
        title: 'Fallback Show',
        kind: 'series',
        streamUrl: 'https://cdn.invalid/fallback.mp4',
        streamFormat: 'direct',
        durationSec: 1440,
        durationLabel: '24m',
      },
    ];
    const resolved = resolvePlayableCatalogItem(fallbackCatalog, 'fallback-series-s1e2');
    assert.ok(resolved);
    assert.equal(resolved.id, 'fallback-series-s1e2');
    assert.equal(resolved.title, 'Fallback Show — Episode 2: Rising Action');
    assert.equal(resolved.streamUrl, 'https://cdn.invalid/fallback.mp4');

    const ep1 = resolvePlayableCatalogItem(SAMPLE_CATALOG, 'ep-201');
    assert.ok(ep1);
    assert.equal(resolveNextPlayableItem(SAMPLE_CATALOG, ep1)?.id, 'ep-202');

    const ep2 = resolvePlayableCatalogItem(SAMPLE_CATALOG, 'ep-202');
    assert.ok(ep2);
    assert.equal(resolveNextPlayableItem(SAMPLE_CATALOG, ep2)?.id, 'feature-001');
  });
});
