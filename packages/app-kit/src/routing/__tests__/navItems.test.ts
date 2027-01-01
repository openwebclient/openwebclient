import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ALL_ROUTE_SLICES,
  APP_KIT_ERROR_CODE,
  APP_VIEW_ID,
  AppKitError,
  PRIMARY_NAV_VIEW_IDS,
  assertNavItemsCoveredByRoutes,
  buildAppNavItems,
  compileRoutes,
  isPrimaryNavViewId,
} from '../index.ts';

describe('app-kit/routing navItems SSOT', () => {
  it('freezes PRIMARY_NAV_VIEW_IDS and guards PrimaryNavViewId values', () => {
    assert.ok(Object.isFrozen(PRIMARY_NAV_VIEW_IDS));
    assert.equal(PRIMARY_NAV_VIEW_IDS.length, 14);
    for (const viewId of PRIMARY_NAV_VIEW_IDS) {
      assert.equal(isPrimaryNavViewId(viewId), true);
    }
    assert.equal(isPrimaryNavViewId(APP_VIEW_ID.DETAILS), false);
    assert.equal(isPrimaryNavViewId(APP_VIEW_ID.READER), false);
    assert.equal(isPrimaryNavViewId('unknown'), false);
    assert.equal(isPrimaryNavViewId(null), false);
  });

  it('derives paths and default labels directly from ALL_ROUTE_SLICES', () => {
    const items = buildAppNavItems({
      capabilities: { multiLibrary: true, liveTvEpg: true, serverAdmin: false },
      includeLibraries: true,
      includePlayer: true,
      includeServers: true,
      includeAuth: true,
      includeAdminOrPlans: true,
    });
    const sliceById = new Map(ALL_ROUTE_SLICES.map((s) => [s.id, s]));
    const serversSlice = sliceById.get(APP_VIEW_ID.SERVERS);
    assert.ok(serversSlice);
    const serversItem = items.find((i) => i.path === serversSlice.paths[0]);
    assert.deepEqual(serversItem, { path: serversSlice.paths[0], label: serversSlice.label });
    assert.equal(serversItem?.label, 'Servers');

    const plansSlice = sliceById.get(APP_VIEW_ID.PLANS);
    assert.ok(plansSlice);
    assert.ok(items.some((i) => i.path === plansSlice.paths[0] && i.label === plansSlice.label));
    assert.ok(!items.some((i) => i.path === sliceById.get(APP_VIEW_ID.ADMIN)?.paths[0]));
  });

  it('applies typed label overrides, visibility toggles, and extraItems validation', () => {
    const custom = buildAppNavItems({
      includeLiveTv: false,
      includeComics: false,
      includeAdminOrPlans: true,
      capabilities: { serverAdmin: true },
      labels: {
        [APP_VIEW_ID.HOME]: 'Start',
        [APP_VIEW_ID.SERVERS]: 'Connect Server',
      },
      includeServers: true,
      extraItems: [{ path: '/music', label: 'Music' }],
    });

    assert.equal(custom[0]?.label, 'Start');
    assert.ok(custom.some((i) => i.path === '/servers' && i.label === 'Connect Server'));
    assert.ok(!custom.some((i) => i.path === '/live-tv'));
    assert.ok(!custom.some((i) => i.path === '/comics'));
    assert.ok(custom.some((i) => i.path === '/admin'));
    assert.ok(custom.some((i) => i.path === '/music' && i.label === 'Music'));

    const allRoutes = compileRoutes(ALL_ROUTE_SLICES);
    assert.doesNotThrow(() => assertNavItemsCoveredByRoutes(custom, allRoutes));
    assert.throws(
      () => assertNavItemsCoveredByRoutes([...custom, { path: '/missing', label: 'Missing' }], allRoutes),
      (err: unknown) => err instanceof AppKitError && err.code === APP_KIT_ERROR_CODE.UNCOVERED_NAV_ITEM,
    );
  });
});
