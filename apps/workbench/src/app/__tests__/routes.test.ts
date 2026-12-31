import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assertNavItemsCoveredByRoutes, assertRoutesCoveredByRegistry } from '@openwebclient/app-kit/routing';
import { workbenchViewRegistry } from '../viewRegistry.ts';
import {
  resolveMatchedWorkbenchRoute,
  resolveWorkbenchNavPath,
  resolveWorkbenchRoute,
  WORKBENCH_NAV_ITEMS,
  WORKBENCH_ROUTES,
} from '../routes.ts';

describe('workbench/routes', () => {
  it('maps every canonical URL 1:1 to a view and direct renderer without legacy aliases', () => {
    assert.equal(WORKBENCH_ROUTES.length, 43);
    const paths = WORKBENCH_ROUTES.map((r) => r.path);
    for (const expected of [
      '/', '/browse', '/live-tv', '/open-media', '/comics', '/reader', '/reader/:id',
      '/details/:id', '/library/:id', '/library/:category', '/player', '/player/:id', '/watch/:id',
      '/search', '/watchlist', '/profiles', '/settings',
      '/libraries', '/music', '/photos', '/downloads', '/history', '/lists', '/calendar',
      '/cast', '/community/:id', '/syncplay', '/live-countdown/:id', '/end-slate',
      '/auth', '/profile-customize', '/plans', '/onboarding', '/migration', '/soft-register',
      '/tos', '/servers', '/admin', '/wizard', '/metadata/:id', '/force-update',
      '/session-expired', '/error',
    ]) {
      assert.ok(paths.includes(expected), `missing route ${expected}`);
    }
    assert.equal(paths.includes('/source'), false);
    assert.equal(paths.includes('/books'), false);
    assert.equal(paths.includes('/items/:id'), false);

    assert.deepEqual(
      WORKBENCH_NAV_ITEMS.map((n) => [n.path, n.label]),
      [
        ['/', 'Home'],
        ['/browse', 'Browse'],
        ['/live-tv', 'Live TV'],
        ['/comics', 'Comics & Manga'],
        ['/watchlist', 'My List'],
        ['/open-media', 'Open Media'],
        ['/player', 'Video Player'],
        ['/search', 'Search'],
        ['/settings', 'Settings'],
      ],
    );

    assert.equal(resolveMatchedWorkbenchRoute(null).view, 'home');
    assert.equal(resolveMatchedWorkbenchRoute({ path: '/library/:category', view: 'library' }).view, 'library');
    assert.equal(resolveMatchedWorkbenchRoute({ path: '/unknown', view: 'comics' }).view, 'comics');
    assert.equal(resolveMatchedWorkbenchRoute({ path: '/unknown' }).view, 'home');
  });

  it('resolves canonical workbench URLs through shared route matching', () => {
    const cases: ReadonlyArray<readonly [string, string, Readonly<Record<string, string>>]> = [
      ['/', 'home', {}],
      ['/browse', 'browse', {}],
      ['/live-tv', 'live-tv', {}],
      ['/open-media', 'open-media', {}],
      ['/comics', 'comics', {}],
      ['/details/movie-7', 'details', { id: 'movie-7' }],
      ['/library/anime', 'library', { id: 'anime' }],
      ['/player', 'player', {}],
      ['/player/movie-7', 'player', { id: 'movie-7' }],
      ['/search', 'search', {}],
      ['/watchlist', 'watchlist', {}],
      ['/profiles', 'profiles', {}],
      ['/settings', 'settings', {}],
      ['/unknown', 'home', {}],
    ];

    for (const [url, view, params] of cases) {
      const resolved = resolveWorkbenchRoute(url);
      assert.equal(resolved.matched.view, view, `view for ${url}`);
      assert.deepEqual(resolved.params, params, `params for ${url}`);
    }
  });

  it('maps nav active paths for player, live playback, details, library, and away routes', () => {
    assert.equal(resolveWorkbenchNavPath('/player/live-1', true), '/live-tv');
    assert.equal(resolveWorkbenchNavPath('/player', true), '/live-tv');
    assert.equal(resolveWorkbenchNavPath('/player/live-1', false), '/player');
    assert.equal(resolveWorkbenchNavPath('/player/movie-1', false), '/player');
    assert.equal(resolveWorkbenchNavPath('/reader', false), '/comics');
    assert.equal(resolveWorkbenchNavPath('/reader/comic-pepper-carrot-ep01', false), '/comics');
    assert.equal(resolveWorkbenchNavPath('/details/movie-1', false), '/browse');
    assert.equal(resolveWorkbenchNavPath('/library/anime', false), '/browse');
    assert.equal(resolveWorkbenchNavPath('/library/collections', false), '/browse');
    assert.equal(resolveWorkbenchNavPath('/open-media', false), '/open-media');
    assert.equal(resolveWorkbenchNavPath('/unknown', false), '/unknown');
  });

  it('maintains 100% totality between WORKBENCH_ROUTES <-> workbenchViewRegistry and WORKBENCH_NAV_ITEMS <-> WORKBENCH_ROUTES', () => {
    assert.doesNotThrow(() => assertRoutesCoveredByRegistry(WORKBENCH_ROUTES, workbenchViewRegistry));
    assert.doesNotThrow(() => assertNavItemsCoveredByRoutes(WORKBENCH_NAV_ITEMS, WORKBENCH_ROUTES));
  });
});
