import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALL_ROUTE_SLICES, ROUTE_PATH, isRoutePath } from '../index.ts';

describe('app-kit/routing ROUTE_PATH and isRoutePath', () => {
  it('freezes ROUTE_PATH and covers every canonical path in ALL_ROUTE_SLICES', () => {
    assert.equal(Object.isFrozen(ROUTE_PATH), true);
    const routePathValues = new Set<string>(Object.values(ROUTE_PATH));
    assert.equal(routePathValues.size, 43);

    const slicePaths = new Set<string>();
    for (const slice of ALL_ROUTE_SLICES) {
      for (const path of slice.paths) {
        slicePaths.add(path);
        assert.equal(routePathValues.has(path), true, `ROUTE_PATH missing slice path "${path}"`);
      }
      if (slice.navGroup !== null) {
        assert.equal(
          routePathValues.has(slice.navGroup),
          true,
          `ROUTE_PATH missing navGroup "${slice.navGroup}"`,
        );
      }
    }
    assert.equal(routePathValues.size, slicePaths.size);
  });

  it('validates canonical paths via isRoutePath and rejects invalid inputs', () => {
    for (const val of Object.values(ROUTE_PATH)) {
      assert.equal(isRoutePath(val), true);
    }

    for (const bad of ['/unknown', '/library/anime', '', null, undefined, 42, {}]) {
      assert.equal(isRoutePath(bad), false);
    }
  });
});
