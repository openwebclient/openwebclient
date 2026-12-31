import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CORE_HOME_ROUTE,
  CORE_ROUTE_SLICES,
  buildAppNavItems,
  compileRoutes,
  extendAppRoutes,
  resolveAppRoute,
  resolveMatchedAppRoute,
  resolveNavPath,
} from '../index.ts';

const CORE_ROUTES = compileRoutes(CORE_ROUTE_SLICES);

describe('app-kit/routing', () => {
  it('defines canonical CORE_ROUTE_SLICES and merges extension routes without duplicates', () => {
    const paths = CORE_ROUTES.map((r) => r.path);
    assert.ok(paths.includes('/'));
    assert.ok(paths.includes('/browse'));
    assert.ok(paths.includes('/library/:category'));
    assert.ok(paths.includes('/details/:id'));
    assert.ok(paths.includes('/player'));
    assert.ok(paths.includes('/player/:id'));
    assert.ok(paths.includes('/watch/:id'));
    assert.ok(paths.includes('/live-tv'));
    assert.ok(paths.includes('/comics'));
    assert.ok(paths.includes('/reader'));
    assert.ok(paths.includes('/reader/:id'));
    assert.ok(paths.includes('/watchlist'));
    assert.ok(paths.includes('/open-media'));
    assert.ok(paths.includes('/search'));
    assert.ok(paths.includes('/profiles'));
    assert.ok(paths.includes('/settings'));

    const extended = extendAppRoutes([
      { path: '/admin', view: 'admin', label: 'Admin' },
      { path: '/settings', view: 'settings', label: 'Custom Settings' },
    ]);
    assert.equal(extended.filter((r) => r.path === '/settings').length, 1);
    assert.equal(extended.find((r) => r.path === '/settings')?.label, 'Custom Settings');
    assert.equal(extended.find((r) => r.path === '/admin')?.view, 'admin');
  });

  it('resolves routes, params, matched fallbacks, and active nav paths', () => {
    const details = resolveAppRoute(CORE_ROUTES, '/details/ep-201?autoplay=1');
    assert.equal(details.matched.view, 'details');
    assert.deepEqual(details.params, { id: 'ep-201' });

    const reader = resolveAppRoute(CORE_ROUTES, '/reader/issue-1');
    assert.equal(reader.matched.view, 'reader');
    assert.deepEqual(reader.params, { id: 'issue-1' });

    const unknown = resolveAppRoute(CORE_ROUTES, '/does-not-exist', CORE_HOME_ROUTE);
    assert.equal(unknown.matched.view, 'home');
    assert.equal(resolveMatchedAppRoute(CORE_ROUTES, null, CORE_HOME_ROUTE).view, 'home');
    assert.equal(resolveMatchedAppRoute(CORE_ROUTES, { path: '/unknown', view: 'comics' }).view, 'comics');

    assert.equal(resolveNavPath(CORE_ROUTES, '/player/live-1', true), '/live-tv');
    assert.equal(resolveNavPath(CORE_ROUTES, '/watch/movie-1', false), '/player');
    assert.equal(resolveNavPath(CORE_ROUTES, '/details/movie-1', false), '/browse');
    assert.equal(resolveNavPath(CORE_ROUTES, '/library/anime', false), '/browse');
    assert.equal(resolveNavPath(CORE_ROUTES, '/reader/c-1', false), '/comics');
    assert.equal(resolveNavPath(CORE_ROUTES, '/settings', false), '/settings');
  });

  it('builds capability-driven navigation items for workbench and composer configurations', () => {
    const workbenchItems = buildAppNavItems({ includePlayer: true });
    assert.ok(workbenchItems.some((i) => i.path === '/player'));
    assert.ok(!workbenchItems.some((i) => i.path === '/admin'));

    const composerAdminItems = buildAppNavItems({
      capabilities: { multiLibrary: true, liveTvEpg: false, serverAdmin: true },
      includeLibraries: true,
      includeServers: true,
      includeAuth: true,
      includeAdminOrPlans: true,
      labels: { home: 'Accueil' },
    });
    assert.equal(composerAdminItems[0]?.label, 'Accueil');
    assert.ok(composerAdminItems.some((i) => i.path === '/libraries'));
    assert.ok(!composerAdminItems.some((i) => i.path === '/live-tv'));
    assert.ok(composerAdminItems.some((i) => i.path === '/admin'));
    assert.ok(!composerAdminItems.some((i) => i.path === '/plans'));
    assert.ok(composerAdminItems.some((i) => i.path === '/servers'));
    assert.ok(composerAdminItems.some((i) => i.path === '/auth'));
  });
});
