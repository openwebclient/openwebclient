import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderContentDetailsHtml, resolveContentDetailsKind } from '../contentDetailsMarkup.ts';

describe('discovery/helpers/contentDetailsMarkup', () => {
  it('resolves audio kinds from kind, libraryId, and explicit contentKind precedence', () => {
    assert.equal(resolveContentDetailsKind({ id: 'a1', title: 'Track', kind: 'AUDIO' }), 'audio');
    assert.equal(resolveContentDetailsKind({ id: 'a2', title: 'Track', kind: 'MUSIC' }), 'audio');
    assert.equal(resolveContentDetailsKind({ id: 'a3', title: 'Track', libraryId: 'lib-music' }), 'audio');
    assert.equal(resolveContentDetailsKind({ id: 'a4', title: 'Track', contentKind: 'audio', kind: 'MOVIE' }), 'audio');
    assert.equal(resolveContentDetailsKind({ id: 'a5', title: 'Film', contentKind: 'movie', kind: 'AUDIO' }), 'movie');
  });

  it('renders audio badge, primary CTA, and standard actions', () => {
    const html = renderContentDetailsHtml(
      {
        id: 'concert-01',
        title: 'Retrovision — Pour Quoi Royale',
        kind: 'AUDIO',
        libraryId: 'lib-music',
        rating: 'G',
        year: 2024,
        durationLabel: '4m',
      },
      false,
    );

    assert.ok(html.includes('data-content-kind="audio"'));
    assert.ok(html.includes('<span class="kind-badge">MUSIC TRACK</span>'));
    assert.ok(html.includes('<button type="button" class="primary" data-action="play">Play Track</button>'));
    assert.ok(html.includes('data-action="watchlist"'));
    assert.ok(html.includes('data-action="download"'));
    assert.equal(html.includes('FEATURE FILM'), false);
    assert.equal(html.includes('Play Movie'), false);
  });

  it('preserves movie, series, live, and collection resolution and markup', () => {
    assert.equal(resolveContentDetailsKind({ id: '1', title: 'Film' }), 'movie');
    assert.equal(resolveContentDetailsKind({ id: '2', title: 'Show', episodes: [{ id: 'e1', title: 'E1' }] }), 'series');
    assert.equal(resolveContentDetailsKind({ id: '3', title: 'News', isLive: true }), 'live');
    assert.equal(resolveContentDetailsKind({ id: '4', title: 'Box', collectionItems: [] }), 'collection');

    const movie = renderContentDetailsHtml({ id: '1', title: 'Test Movie', rating: 'PG-13' }, true);
    assert.ok(movie.includes('data-content-kind="movie"'));
    assert.ok(movie.includes('FEATURE FILM'));
    assert.ok(movie.includes('Play Movie'));
    assert.ok(movie.includes('Remove from List'));

    const series = renderContentDetailsHtml({ id: '2', title: 'Test Series', episodes: [{ id: 'e1', title: 'E1' }] }, false);
    assert.ok(series.includes('data-content-kind="series"'));
    assert.ok(series.includes('<span class="kind-badge">SERIES</span>'));
    assert.ok(series.includes('Play S1:E1'));

    const live = renderContentDetailsHtml({ id: '3', title: 'Live News', isLive: true }, false);
    assert.ok(live.includes('data-content-kind="live"'));
    assert.ok(live.includes('<span class="kind-badge">LIVE BROADCAST</span>'));
    assert.ok(live.includes('Watch Live Broadcast'));
    assert.equal(live.includes('data-action="download"'), false);

    const collection = renderContentDetailsHtml(
      { id: '4', title: 'Collection', collectionItems: [{ id: 'm1', title: 'Part 1', kind: 'MOVIE' }] },
      false,
    );
    assert.ok(collection.includes('data-content-kind="collection"'));
    assert.ok(collection.includes('LIBRARY COLLECTION · 1 TITLES AVAILABLE'));
    assert.ok(collection.includes('Play Featured Title'));
    assert.equal(collection.includes('data-action="watchlist"'), false);
  });
});
