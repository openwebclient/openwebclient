import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderContentDetailsHtml, resolveContentDetailsKind } from '../contentDetailsMarkup.ts';

describe('discovery/helpers/contentDetailsMarkup', () => {
  it('resolves movie, series, live, and collection kinds and renders details HTML', () => {
    assert.equal(resolveContentDetailsKind({ id: '1', title: 'Film' }), 'movie');
    assert.equal(resolveContentDetailsKind({ id: '2', title: 'Show', episodes: [{ id: 'e1', title: 'E1' }] }), 'series');
    assert.equal(resolveContentDetailsKind({ id: '3', title: 'News', isLive: true }), 'live');
    assert.equal(resolveContentDetailsKind({ id: '4', title: 'Box', collectionItems: [] }), 'collection');

    const html = renderContentDetailsHtml({ id: '1', title: 'Test Movie', rating: 'PG-13' }, true);
    assert.ok(html.includes('FEATURE FILM'));
    assert.ok(html.includes('Remove from List'));
  });
});
