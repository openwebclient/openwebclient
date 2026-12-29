import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { syncWorkbenchPlayerParity } from '../episodeDrawerSync.ts';

describe('syncWorkbenchPlayerParity', () => {
  it('hides #btn-episodes-drawer for standalone movies and live channels, and shows it for series', () => {
    const btn = { hidden: false, addEventListener: () => {} };
    const drawer = {
      open: true,
      seasons: [] as unknown[],
      activeSeasonNumber: 1,
      currentEpisodeId: '',
      addEventListener: () => {},
    };
    const origDocument = globalThis.document;
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: {
        getElementById: (id: string) => (id === 'episode-drawer' ? drawer : id === 'btn-episodes-drawer' ? btn : null),
        dispatchEvent: () => true,
      },
    });

    try {
      const player = { getState: () => ({ upNextItem: null }) } as never;
      const base = { category: 'scifi', rating: 'PG-13', year: 2012, durationLabel: '12m' } as const;
      syncWorkbenchPlayerParity(null, player, {
        ...base,
        id: 'scifi-007',
        title: 'Tears of Steel',
        kind: 'movie',
        streamUrl: 'https://example.invalid/tos.mpd',
        streamFormat: 'dash',
        durationSec: 734,
        synopsis: 'Sci-fi short.',
      });
      assert.equal(btn.hidden, true);
      assert.equal(drawer.open, false);

      syncWorkbenchPlayerParity(null, player, {
        ...base,
        id: 'ch-102',
        title: 'Live Channel',
        kind: 'live',
        isLive: true,
        streamUrl: 'https://example.invalid/live.m3u8',
        streamFormat: 'hls',
        durationSec: 0,
        synopsis: 'Live.',
      });
      assert.equal(btn.hidden, true);

      syncWorkbenchPlayerParity(null, player, {
        ...base,
        id: 'series-002',
        title: 'Series Two',
        kind: 'series',
        streamUrl: 'https://example.invalid/ep1.mp4',
        streamFormat: 'direct',
        durationSec: 300,
        synopsis: 'Series.',
      });
      assert.equal(btn.hidden, false);
    } finally {
      Object.defineProperty(globalThis, 'document', { configurable: true, value: origDocument });
    }
  });
});
