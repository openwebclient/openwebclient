import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { syncPlayerEpisodeDrawer, type EpisodeDrawerElementLike } from '../episodeDrawerSync.ts';

describe('app-kit/player/episodeDrawerSync', () => {
  it('syncs nextEpisodeItem, toggles episodes button visibility, and binds episode select once', () => {
    const listeners = new Map<string, Array<(ev: Event) => void>>();
    const drawer: EpisodeDrawerElementLike = {
      seasons: [],
      activeSeasonNumber: 1,
      currentEpisodeId: '',
      open: false,
      addEventListener: (type, fn) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
    };
    const btn = { hidden: true, addEventListener: () => undefined };
    const mounted = { nextEpisodeItem: null as { id: string; title: string; thumbnailUrl?: string } | null };
    const selected: string[] = [];

    syncPlayerEpisodeDrawer({
      mounted,
      upNext: { id: 'ep-2', title: 'Ep 2', posterUrl: 'https://cdn.invalid/2.jpg' },
      displayItem: { id: 'ep-1', kind: 'series' },
      drawer,
      episodesButton: btn,
      readRawSeasons: () => [{ id: 's1', title: 'Season 1' }],
      readRawEpisodes: () => [
        { id: 'ep-1', title: 'Ep 1', seasonId: 's1', episodeNumber: 1 },
        { id: 'ep-2', title: 'Ep 2', seasonId: 's1', episodeNumber: 2 },
      ],
      onSelectEpisode: (_item, ep) => {
        selected.push(String(Reflect.get(ep as object, 'id')));
      },
    });

    assert.equal(mounted.nextEpisodeItem?.id, 'ep-2');
    assert.equal(btn.hidden, false);
    assert.equal(drawer.currentEpisodeId, 'ep-1');

    const selectHandlers = listeners.get('sbc-episode-select') ?? [];
    assert.equal(selectHandlers.length, 1);
    const ev = new Event('sbc-episode-select');
    Object.defineProperty(ev, 'detail', { value: { episode: { id: 'ep-2' } } });
    selectHandlers[0]?.(ev);
    assert.deepEqual(selected, ['ep-2']);
  });
});
