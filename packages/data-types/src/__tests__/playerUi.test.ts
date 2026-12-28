import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type {
  EpisodeDrawerItem,
  EpisodeDrawerSeason,
  MediaElementSourceLike,
  ShakaModuleLike,
} from '../playerUi.ts';

describe('data-types/playerUi', () => {
  it('models adaptive Shaka module and episode drawer UI contracts', () => {
    const item: EpisodeDrawerItem = { id: 'ep-1', title: 'Pilot', seasonNumber: 1, episodeNumber: 1 };
    const season: EpisodeDrawerSeason = { seasonNumber: 1, label: 'Season 1', episodes: [item] };
    const source: MediaElementSourceLike = { getMediaElement: () => null };
    class MockPlayer {
      async attach() {}
      async load() {}
    }
    const shaka: ShakaModuleLike = { Player: MockPlayer };

    assert.equal(season.episodes[0]?.title, 'Pilot');
    assert.equal(source.getMediaElement(), null);
    assert.equal(typeof shaka.Player, 'function');
  });
});
