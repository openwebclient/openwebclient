import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEpisodeSelectors, episodeSelectors } from '#src/selectors/createEpisodeSelectors';

describe('createEpisodeSelectors', () => {
  it('resolves localized titles, duration fallbacks, synopsis, rating, and thumbnail fallbacks', () => {
    const sel = createEpisodeSelectors('currentEpisode');
    const state = {
      locale: 'ja-JP',
      catalog: {
        currentEpisode: {
          id: 'ep-5',
          title: { 'en-us': 'Starlight', 'ja-jp': 'Hoshizora' },
          duration: 1440,
          synopsis: 'Episode five',
          rating: 'TV-14',
          posterUrl: '/poster.jpg',
        },
      },
    };
    const ep = sel['currentEpisode']?.(state);
    assert.equal(ep && typeof ep === 'object' ? Reflect.get(ep, 'id') : undefined, 'ep-5');
    assert.equal(sel['currentEpisodeTitle']?.(state), 'Hoshizora');
    assert.equal(sel['currentEpisodeDuration']?.(state), 1440);
    assert.equal(sel['currentEpisodeSynopsis']?.(state), 'Episode five');
    assert.equal(sel['currentEpisodeRating']?.(state), 'TV-14');
    assert.equal(sel['currentEpisodeThumbnail']?.(state), '/poster.jpg');
    assert.equal(sel['currentEpisodeTitle']?.({}), '');
    assert.equal(sel['currentEpisodeDuration']?.({ catalog: { currentEpisode: { duration: Number.NaN } } }), null);
  });

  it('generates symmetrical currentEpisode* and nextEpisode* selectors', () => {
    const state = {
      catalog: {
        currentEpisode: { id: 'ep-10', title: 'Pilot', durationSec: 1400 },
        nextEpisode: { id: 'ep-11', title: 'Arc 2', durationSec: 1450 },
      },
    };
    assert.equal(episodeSelectors['currentEpisodeId']?.(state), 'ep-10');
    assert.equal(episodeSelectors['nextEpisodeTitle']?.(state), 'Arc 2');
    assert.equal(episodeSelectors['currentEpisodeId']?.({}), null);
  });
});
