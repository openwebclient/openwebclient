import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  APP_KIT_ERROR_CODE,
  AppKitError,
  ALL_ROUTE_SLICES,
  APP_PATHS,
  APP_VIEW_ID,
  CORE_ROUTE_SLICES,
  EXTENDED_APP_ROUTES,
  ROUTE_TIER,
  UnknownViewError,
  assertNavItemsCoveredByRoutes,
  assertRouteComponentGroupsCovered,
  assertRoutesCoveredByRegistry,
  buildAppNavItems,
  compileRoutes,
  createTieredViewRegistry,
  needsPlaybackEngine,
  resolveNavPath,
  type CoreAppViewId,
  type ExtendedAppViewId,
  type LazyViewLoader,
} from '../index.ts';
import { SHARED_ROUTE_COPY } from '../routeCopy.ts';

describe('app-kit/routing manifest, paths & tieredViewRegistry', () => {
  it('defines exhaustive APP_VIEW_ID, ALL_ROUTE_SLICES, SHARED_ROUTE_COPY, and derived tables', () => {
    const ids = Object.values(APP_VIEW_ID);
    assert.equal(ids.length, 39);
    assert.equal(ALL_ROUTE_SLICES.length, 39);
    assert.equal(Object.keys(SHARED_ROUTE_COPY).length, 39);

    const coreCount = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).length;
    const extCount = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.EXTENDED).length;
    assert.equal(coreCount, 13);
    assert.equal(extCount, 26);
    const coreRoutes = compileRoutes(CORE_ROUTE_SLICES);
    const allRoutes = compileRoutes(ALL_ROUTE_SLICES);
    assert.ok(coreRoutes.length >= 13);
    assert.equal(EXTENDED_APP_ROUTES.length, 26);
    assert.equal(allRoutes.length, coreRoutes.length + EXTENDED_APP_ROUTES.length);

    assert.equal(needsPlaybackEngine('player'), true);
    assert.equal(needsPlaybackEngine('live-tv'), true);
    assert.equal(needsPlaybackEngine('open-media'), true);
    assert.equal(needsPlaybackEngine('home'), false);
    assert.equal(needsPlaybackEngine('unknown'), false);
  });

  it('builds typed paths and resolves navGroup mechanically without startsWith heuristics', () => {
    assert.equal(APP_PATHS.home(), '/');
    assert.equal(APP_PATHS.browse(), '/browse');
    assert.equal(APP_PATHS.library('sci fi'), '/library/sci%20fi');
    assert.equal(APP_PATHS.details('ep-1'), '/details/ep-1');
    assert.equal(APP_PATHS.player(), '/player');
    assert.equal(APP_PATHS.player('m-1'), '/player/m-1');
    assert.equal(APP_PATHS.reader(), '/reader');
    assert.equal(APP_PATHS.reader('c-1', 4), '/reader/c-1?page=4');
    assert.equal(APP_PATHS.community('c-1'), '/community/c-1');
    assert.equal(APP_PATHS.liveCountdown('e-1'), '/live-countdown/e-1');
    assert.equal(APP_PATHS.metadata('m-1'), '/metadata/m-1');
    assert.equal(APP_PATHS.watch('m-1'), '/watch/m-1');
    assert.equal(APP_PATHS.liveTv(), '/live-tv');
    assert.equal(APP_PATHS.comics(), '/comics');
    assert.equal(APP_PATHS.watchlist(), '/watchlist');
    assert.equal(APP_PATHS.openMedia(), '/open-media');
    assert.equal(APP_PATHS.search(), '/search');
    assert.equal(APP_PATHS.profiles(), '/profiles');
    assert.equal(APP_PATHS.settings(), '/settings');
    assert.equal(APP_PATHS.libraries(), '/libraries');
    assert.equal(APP_PATHS.music(), '/music');
    assert.equal(APP_PATHS.photos(), '/photos');
    assert.equal(APP_PATHS.downloads(), '/downloads');
    assert.equal(APP_PATHS.history(), '/history');
    assert.equal(APP_PATHS.lists(), '/lists');
    assert.equal(APP_PATHS.calendar(), '/calendar');
    assert.equal(APP_PATHS.cast(), '/cast');
    assert.equal(APP_PATHS.syncplay(), '/syncplay');
    assert.equal(APP_PATHS.endSlate(), '/end-slate');
    assert.equal(APP_PATHS.auth(), '/auth');
    assert.equal(APP_PATHS.profileCustomize(), '/profile-customize');
    assert.equal(APP_PATHS.plans(), '/plans');
    assert.equal(APP_PATHS.onboarding(), '/onboarding');
    assert.equal(APP_PATHS.migration(), '/migration');
    assert.equal(APP_PATHS.softRegister(), '/soft-register');
    assert.equal(APP_PATHS.tos(), '/tos');
    assert.equal(APP_PATHS.servers(), '/servers');
    assert.equal(APP_PATHS.admin(), '/admin');
    assert.equal(APP_PATHS.wizard(), '/wizard');
    assert.equal(APP_PATHS.forceUpdate(), '/force-update');
    assert.equal(APP_PATHS.sessionExpired(), '/session-expired');
    assert.equal(APP_PATHS.error(), '/error');

    const allRoutes = compileRoutes(ALL_ROUTE_SLICES);
    assert.equal(resolveNavPath(allRoutes, '/library/anime', false), '/browse');
    assert.equal(resolveNavPath(allRoutes, '/details/m-1', false), '/browse');
    assert.equal(resolveNavPath(allRoutes, '/reader/c-1', false), '/comics');
    assert.equal(resolveNavPath(allRoutes, '/player/m-1', true), '/live-tv');
    assert.equal(resolveNavPath(allRoutes, '/watch/m-1', false), '/player');
  });

  it('loads core views eagerly and defers extended views with caching and in-flight deduplication', async () => {
    let extendedCalls = 0;
    let homeCalls = 0;

    const coreIds = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const extIds = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.EXTENDED).map((s) => s.id);

    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
      coreIds.map((id) => [
        id,
        async () => {
          if (id === 'home') homeCalls += 1;
          return () => {};
        },
      ]),
    );
    const coreHolder: object = { coreMap };
    const core: Record<CoreAppViewId, LazyViewLoader> = Reflect.get(coreHolder, 'coreMap');

    const registry = createTieredViewRegistry({
      core,
      loadExtended: async () => {
        extendedCalls += 1;
        const extMap: Record<string, LazyViewLoader> = Object.fromEntries(
          extIds.map((id) => [
            id,
            async () => ({ mount() {}, unmount() {} }),
          ]),
        );
        const extHolder: object = { extMap };
        return Reflect.get(extHolder, 'extMap');
      },
    });

    assert.equal(registry.getCached('home'), null);
    const [h1, h2] = await Promise.all([registry.load('home'), registry.load('home')]);
    assert.equal(h1, h2);
    assert.equal(homeCalls, 1);
    assert.equal(extendedCalls, 0);

    const adminEntry = await registry.load('admin');
    assert.equal(extendedCalls, 1);
    assert.equal(registry.getCached('admin'), adminEntry);

    await registry.load('servers');
    assert.equal(extendedCalls, 1);

    await assert.rejects(
      () => registry.load('nonexistent-view' as CoreAppViewId),
      (err: unknown) => err instanceof UnknownViewError && err.view === 'nonexistent-view',
    );
  });

  it('enforces fail-fast totality across routes<->viewRegistry, navItems<->routes, and componentGroups', () => {
    const coreIds = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const extIds = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.EXTENDED).map((s) => s.id);
    const coreMap = Object.fromEntries(coreIds.map((id) => [id, async () => () => {}]));
    const extMap = Object.fromEntries(extIds.map((id) => [id, async () => () => {}]));
    const coreHolder: object = { coreMap };
    const extHolder: object = { extMap };
    const core: Record<CoreAppViewId, LazyViewLoader> = Reflect.get(coreHolder, 'coreMap');
    const ext: Record<ExtendedAppViewId, LazyViewLoader> = Reflect.get(extHolder, 'extMap');
    const registry = createTieredViewRegistry({ core, loadExtended: async () => ext });
    const allRoutes = compileRoutes(ALL_ROUTE_SLICES);

    assert.doesNotThrow(() => assertRoutesCoveredByRegistry(allRoutes, registry));
    assert.throws(
      () => assertRoutesCoveredByRegistry([{ path: '/bogus', view: 'bogus-view' as CoreAppViewId }], registry),
      UnknownViewError,
    );

    const navItems = buildAppNavItems({ includePlayer: true, includeLibraries: true, includeServers: true, includeAuth: true, includeAdminOrPlans: true, capabilities: { multiLibrary: true, liveTvEpg: true, serverAdmin: true } });
    assert.doesNotThrow(() => assertNavItemsCoveredByRoutes(navItems, allRoutes));
    assert.throws(
      () => assertNavItemsCoveredByRoutes([{ path: '/dead-link', label: 'Dead' }], allRoutes),
      (err: unknown) => err instanceof AppKitError && err.code === APP_KIT_ERROR_CODE.UNCOVERED_NAV_ITEM && /not covered by any route/.test(err.message),
    );

    assert.throws(
      () => assertRouteComponentGroupsCovered(ALL_ROUTE_SLICES, { shell: () => {} } as never),
      (err: unknown) => err instanceof AppKitError && err.code === APP_KIT_ERROR_CODE.UNKNOWN_COMPONENT_GROUP && /unknown componentGroup/.test(err.message),
    );
  });
});
