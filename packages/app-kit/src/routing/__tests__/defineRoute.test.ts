import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_APP_ROUTES,
  ALL_ROUTE_SLICES,
  APP_ROUTE_MANIFEST,
  APP_VIEW_ID,
  CORE_APP_ROUTES,
  CORE_ROUTE_SLICES,
  EXTENDED_ROUTE_SLICES,
  VIEW_COMPONENT_GROUPS,
  bindRouteLoaders,
  compileRoutes,
  createTieredViewRegistry,
  defineRoute,
  resolveAppRoute,
  type AppViewId,
  type CoreAppViewId,
  type ExtendedAppViewId,
  type LazyViewLoader,
  type RouteSlice,
} from '../index.ts';

describe('app-kit/routing defineRoute, compileRoutes & bindRouteLoaders', () => {
  it('derives CoreAppViewId, ExtendedAppViewId, and AppViewId from canonical slices', () => {
    assert.equal(CORE_ROUTE_SLICES.length, 13);
    assert.equal(EXTENDED_ROUTE_SLICES.length, 26);
    assert.equal(ALL_ROUTE_SLICES.length, 39);

    const sampleCore: CoreAppViewId = 'details';
    const sampleExt: ExtendedAppViewId = 'admin';
    const sampleApp: AppViewId = sampleCore;
    assert.equal(sampleApp, 'details');
    assert.equal(sampleExt, 'admin');

    const customSlice: RouteSlice<'custom-view', 'core'> = defineRoute({
      id: 'custom-view',
      tier: 'core',
      paths: ['/custom/:id'],
      label: 'Custom',
      navGroup: null,
      componentGroups: ['shell'],
      layoutVariant: 'utility',
      mountPolicy: 'replace',
      needsPlaybackEngine: false,
    });
    assert.equal(Object.isFrozen(customSlice), true);
    assert.equal(Object.isFrozen(customSlice.paths), true);
    assert.equal(Object.isFrozen(customSlice.componentGroups), true);
  });

  it('enables 1-hop resolution via compileRoutes and bindRouteLoaders', async () => {
    const coreIds = Object.values(APP_VIEW_ID).filter(
      (id): id is CoreAppViewId => APP_ROUTE_MANIFEST[id].tier === 'core',
    );
    const extIds = Object.values(APP_VIEW_ID).filter(
      (id): id is ExtendedAppViewId => APP_ROUTE_MANIFEST[id].tier === 'extended',
    );

    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
      coreIds.map((id) => [id, async () => () => {}]),
    );
    const coreHolder: object = { coreMap };
    const core: Record<CoreAppViewId, LazyViewLoader> = Reflect.get(coreHolder, 'coreMap');

    const registry = createTieredViewRegistry({
      core,
      loadExtended: async () => {
        const extMap: Record<string, LazyViewLoader> = Object.fromEntries(
          extIds.map((id) => [id, async () => ({ mount() {}, unmount() {} })]),
        );
        const extHolder: object = { extMap };
        return Reflect.get(extHolder, 'extMap');
      },
    });

    const compiled = compileRoutes(ALL_ROUTE_SLICES);
    const bound = bindRouteLoaders(compiled, registry);
    const { matched, params } = resolveAppRoute(bound, '/player/ep-42');

    assert.equal(matched.view, 'player');
    assert.deepEqual(params, { id: 'ep-42' });
    assert.deepEqual(matched.componentGroups, ['shell', 'player']);
    assert.equal(matched.layoutVariant, 'theater');
    assert.equal(matched.mountPolicy, 'managed-slot');
    assert.equal(matched.needsPlaybackEngine, true);

    const loadedView = await matched.loadView();
    assert.equal(typeof loadedView.mount, 'function');

    const adminMatch = resolveAppRoute(bound, '/admin');
    assert.deepEqual(adminMatch.matched.componentGroups, ['shell', 'admin']);
    assert.equal(adminMatch.matched.needsPlaybackEngine, false);
    const adminView = await adminMatch.matched.loadView();
    assert.equal(typeof adminView.unmount, 'function');
  });

  it('preserves deprecated aliases consistent with compiled slices', () => {
    assert.deepEqual(CORE_APP_ROUTES, compileRoutes(CORE_ROUTE_SLICES));
    assert.deepEqual(ALL_APP_ROUTES, compileRoutes(ALL_ROUTE_SLICES));
    for (const slice of ALL_ROUTE_SLICES) {
      assert.equal(APP_ROUTE_MANIFEST[slice.id], slice);
      assert.deepEqual(VIEW_COMPONENT_GROUPS[slice.id], slice.componentGroups);
    }
  });
});
