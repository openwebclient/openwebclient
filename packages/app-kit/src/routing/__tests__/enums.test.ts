import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  ALL_ROUTE_SLICES,
  COMPONENT_GROUP_ID,
  ROUTE_LAYOUT_VARIANT,
  ROUTE_MOUNT_POLICY,
  ROUTE_TIER,
  bindRouteLoaders,
  compileRoutes,
  createTieredViewRegistry,
  isComponentGroupId,
  isRouteLayoutVariant,
  isRouteMountPolicy,
  isRouteTier,
  type CoreAppViewId,
  type LazyViewLoader,
} from '../index.ts';

describe('app-kit/routing frozen enums and runtime guards', () => {
  it('freezes all four routing enum objects', () => {
    assert.equal(Object.isFrozen(ROUTE_TIER), true);
    assert.equal(Object.isFrozen(ROUTE_LAYOUT_VARIANT), true);
    assert.equal(Object.isFrozen(ROUTE_MOUNT_POLICY), true);
    assert.equal(Object.isFrozen(COMPONENT_GROUP_ID), true);
  });

  it('validates enum values via runtime guards and rejects invalid inputs', () => {
    for (const val of Object.values(ROUTE_TIER)) assert.equal(isRouteTier(val), true);
    for (const val of Object.values(ROUTE_LAYOUT_VARIANT)) assert.equal(isRouteLayoutVariant(val), true);
    for (const val of Object.values(ROUTE_MOUNT_POLICY)) assert.equal(isRouteMountPolicy(val), true);
    for (const val of Object.values(COMPONENT_GROUP_ID)) assert.equal(isComponentGroupId(val), true);

    for (const bad of ['invalid', '', null, undefined, 42, {}]) {
      assert.equal(isRouteTier(bad), false);
      assert.equal(isRouteLayoutVariant(bad), false);
      assert.equal(isRouteMountPolicy(bad), false);
      assert.equal(isComponentGroupId(bad), false);
    }
  });

  it('produces 1-hop BoundRoute metadata matching ALL_ROUTE_SLICES', async () => {
    const coreIds = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const extIds = ALL_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.EXTENDED).map((s) => s.id);
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
      coreIds.map((id) => [id, async () => () => {}]),
    );
    const coreHolder: object = { coreMap };
    const core: Record<CoreAppViewId, LazyViewLoader> = Reflect.get(coreHolder, 'coreMap');

    const registry = createTieredViewRegistry({
      core,
      loadExtended: async () => {
        const extMap: Record<string, LazyViewLoader> = Object.fromEntries(
          extIds.map((id) => [id, async () => () => {}]),
        );
        const extHolder: object = { extMap };
        return Reflect.get(extHolder, 'extMap');
      },
    });

    const bound = bindRouteLoaders(compileRoutes(ALL_ROUTE_SLICES), registry);
    assert.equal(bound.length, 43);
    for (const route of bound) {
      assert.equal(Object.isFrozen(route), true);
      assert.equal(typeof route.loadView, 'function');
      assert.equal(isRouteTier(route.tier), true);
      assert.equal(isRouteLayoutVariant(route.layoutVariant), true);
      assert.equal(isRouteMountPolicy(route.mountPolicy), true);
    }
    const firstBound = bound[0];
    assert.ok(firstBound);
    const homeView = await firstBound.loadView();
    assert.equal(typeof homeView.mount, 'function');
  });

  it('avoids deprecated routing exports in migrated app-kit and workbench entrypoints', () => {
    const repoRoot = resolve(import.meta.dirname, '../../../../..');
    const deprecatedPattern = /\b(CORE_APP_ROUTES|ALL_APP_ROUTES|APP_ROUTE_MANIFEST|VIEW_COMPONENT_GROUPS)\b/;
    const targets = [
      'packages/app-kit/src/app/createMediaAppBoot.ts',
      'packages/app-kit/src/app/mountOpenClientShell.ts',
      'packages/app-kit/src/app/routePrefetch.ts',
      'packages/app-kit/src/app/shellNavSync.ts',
      'packages/app-kit/src/app/shellSlotManager.ts',
      'apps/workbench/src/app/routes.ts',
    ];
    for (const relPath of targets) {
      const source = readFileSync(resolve(repoRoot, relPath), 'utf8');
      assert.equal(deprecatedPattern.test(source), false, `Unexpected deprecated routing import in ${relPath}`);
    }
  });
});
