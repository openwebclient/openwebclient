import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_ROUTE_SLICES,
  APP_PATHS,
  compileRoutes,
} from '@openwebclient/app-kit/routing';
import {
  parsePlaybackStartTimeSec,
  parseReaderPageNumber,
  parseSearchQueryParam,
  restoreDeepLink,
  sanitizeDeepLinkQuery,
  stripBasePath,
} from '@openwebclient/app-kit/routing/deep-link';

describe('app-kit/routing deepLink', () => {
  it('strips basePath cleanly without mangling segment-prefixed paths', () => {
    assert.equal(stripBasePath('/openwebclient/player/m-1?t=120', '/openwebclient'), '/player/m-1?t=120');
    assert.equal(stripBasePath('/openwebclient/player/m-1?t=120', '/openwebclient/'), '/player/m-1?t=120');
    assert.equal(stripBasePath('/openwebclient', '/openwebclient'), '/');
    assert.equal(stripBasePath('/openwebclient-other/browse', '/openwebclient'), '/openwebclient-other/browse');
    assert.equal(stripBasePath('/details/ep-1', '/'), '/details/ep-1');
  });

  it('sanitizes playback start time, reader page, and search query params safely', () => {
    assert.equal(parsePlaybackStartTimeSec('/player/m-1?t=120'), 120);
    assert.equal(parsePlaybackStartTimeSec('?t=45.9'), 45);
    assert.equal(parsePlaybackStartTimeSec('?t=-10'), null);
    assert.equal(parsePlaybackStartTimeSec('?t=abc'), null);
    assert.equal(parsePlaybackStartTimeSec('?t=NaN'), null);

    assert.equal(parseReaderPageNumber('/reader/ch-1?page=3'), 3);
    assert.equal(parseReaderPageNumber('?page=0'), null);
    assert.equal(parseReaderPageNumber('?page=-2'), null);
    assert.equal(parseReaderPageNumber('?page=bad'), null);

    assert.equal(parseSearchQueryParam('/search?q=Sintel%204K'), 'Sintel 4K');
    assert.equal(parseSearchQueryParam('/search?q=%3Cscript%3E'), 'script');
    assert.equal(parseSearchQueryParam('/search?q=   '), '');

    const q = sanitizeDeepLinkQuery('/player/m-1?t=120&page=3&q=hello&theme=light');
    assert.equal(q.startTimeSec, 120);
    assert.equal(q.readerPage, 3);
    assert.equal(q.searchQuery, 'hello');
    assert.equal(q.theme, 'light');
  });

  it('restores cold deep links across basePath, params, and query for all primary routes', () => {
    const allRoutes = compileRoutes(ALL_ROUTE_SLICES);
    const details = restoreDeepLink(allRoutes, '/app/details/ep-42', { basePath: '/app' });
    assert.equal(details.matched.view, 'details');
    assert.equal(details.params['id'], 'ep-42');

    const player = restoreDeepLink(allRoutes, '/app/player/scifi-007?t=120', { basePath: '/app' });
    assert.equal(player.matched.view, 'player');
    assert.equal(player.params['id'], 'scifi-007');
    assert.equal(player.query.startTimeSec, 120);

    const reader = restoreDeepLink(allRoutes, '/app/reader/ch-3?page=3', { basePath: '/app' });
    assert.equal(reader.matched.view, 'reader');
    assert.equal(reader.params['id'], 'ch-3');
    assert.equal(reader.query.readerPage, 3);

    const library = restoreDeepLink(allRoutes, '/app/library/anime', { basePath: '/app' });
    assert.equal(library.matched.view, 'library');
    assert.equal(library.params['id'], 'anime');

    const search = restoreDeepLink(allRoutes, '/app/search?q=Joe%20Louis', { basePath: '/app' });
    assert.equal(search.matched.view, 'search');
    assert.equal(search.query.searchQuery, 'Joe Louis');
  });

  it('builds typed deep-link paths with APP_PATHS.player and APP_PATHS.search', () => {
    assert.equal(APP_PATHS.player('m-1', 120), '/player/m-1?t=120');
    assert.equal(APP_PATHS.player('m-1', 0), '/player/m-1');
    assert.equal(APP_PATHS.search('Sintel'), '/search?q=Sintel');
    assert.equal(APP_PATHS.search('   '), '/search');
  });
});
