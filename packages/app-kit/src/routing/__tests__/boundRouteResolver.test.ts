import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_ROUTE_SLICES,
  APP_KIT_ERROR_CODE,
  APP_VIEW_ID,
  AppKitError,
  ROUTE_PATH,
  ROUTE_TIER,
  createBoundRouteResolver,
  createTieredViewRegistry,
  type CoreAppViewId,
  type LazyViewLoader,
} from '../index.ts';

const createTestRegistry = () => {
  const coreIds = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
  const extIds = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.EXTENDED).map((s) => s.id);
  const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
    coreIds.map((id) => [id, async () => () => {}]),
  );
  const coreHolder: object = { coreMap };
  const core: Record<CoreAppViewId, LazyViewLoader> = Reflect.get(coreHolder, 'coreMap');

  return createTieredViewRegistry({
    core,
    loadExtended: async () => {
      const extMap: Record<string, LazyViewLoader> = Object.fromEntries(
        extIds.map((id) => [id, async () => () => {}]),
      );
      const extHolder: object = { extMap };
      return Reflect.get(extHolder, 'extMap');
    },
  });
};

describe('app-kit/routing createBoundRouteResolver', () => {
  it('compiles slices, binds loaders, and resolves default fallback by defaultViewId', async () => {
    const ensured: string[] = [];
    const resolver = createBoundRouteResolver({
      slices: ALL_ROUTE_SLICES,
      registry: createTestRegistry(),
      ensureComponentsForView: async (view) => {
        ensured.push(view);
      },
      areComponentsLoadedForView: () => true,
    });

    assert.equal(Object.isFrozen(resolver), true);
    assert.equal(Object.isFrozen(resolver.routes), true);
    assert.equal(resolver.routes.length, 43);
    assert.equal(resolver.fallbackRoute.view, APP_VIEW_ID.HOME);
    assert.equal(resolver.fallbackRoute.path, ROUTE_PATH.HOME);

    const details = resolver.resolveRoute('/details/movie-42');
    assert.equal(details.matched.view, APP_VIEW_ID.DETAILS);
    assert.deepEqual(details.params, { id: 'movie-42' });

    const unmatched = resolver.resolveRoute('/does-not-exist');
    assert.equal(unmatched.matched.view, APP_VIEW_ID.HOME);

    assert.equal(resolver.resolveMatchedRoute(null).view, APP_VIEW_ID.HOME);
    assert.equal(resolver.resolveMatchedRoute({ path: '/unknown', view: APP_VIEW_ID.COMICS }).view, APP_VIEW_ID.COMICS);

    assert.equal(resolver.resolveNavPath('/player/live-1', true), ROUTE_PATH.LIVE_TV);
    assert.equal(resolver.resolveNavPath('/watch/movie-1', false), ROUTE_PATH.PLAYER);
    assert.equal(resolver.resolveNavPath('/details/movie-1', false), ROUTE_PATH.BROWSE);

    await details.matched.ensureComponents?.();
    assert.deepEqual(ensured, [APP_VIEW_ID.DETAILS]);
    assert.equal(details.matched.areComponentsLoaded?.(), true);
  });

  it('supports custom defaultViewId independent of slice ordering and throws on empty slices', () => {
    const nonHomeFirst = [
      ...ALL_ROUTE_SLICES.filter((s) => s.id !== APP_VIEW_ID.HOME),
      ...ALL_ROUTE_SLICES.filter((s) => s.id === APP_VIEW_ID.HOME),
    ];
    const resolver = createBoundRouteResolver({
      slices: nonHomeFirst,
      registry: createTestRegistry(),
      defaultViewId: APP_VIEW_ID.BROWSE,
    });

    assert.equal(resolver.fallbackRoute.view, APP_VIEW_ID.BROWSE);
    assert.equal(resolver.resolveRoute('/nonexistent').matched.view, APP_VIEW_ID.BROWSE);

    assert.throws(
      () =>
        createBoundRouteResolver({
          slices: [],
          registry: createTestRegistry(),
        }),
      (err: unknown) => err instanceof AppKitError && err.code === APP_KIT_ERROR_CODE.MISSING_FALLBACK_ROUTE && /requires at least one route/.test(err.message),
    );
  });
});
