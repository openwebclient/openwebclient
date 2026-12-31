import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CORE_ROUTE_SLICES,
  ROUTE_TIER,
  bindRouteLoaders,
  compileRoutes,
  createTieredViewRegistry,
  type CoreAppViewId,
  type ExtendedAppViewId,
  type LazyViewLoader,
} from '../../routing/index.ts';
import { createMediaAppBoot } from '../createMediaAppBoot.ts';

interface TestEnv {
  readonly viewHostEl: HTMLElement;
  readonly mainEl: HTMLElement;
  readonly shellEl: HTMLElement;
  readonly navEl: {
    layout: 'top-bar' | 'rail' | 'bottom-tabs';
    collapsible: boolean;
    items: Array<{ path: string; label: string }>;
    activePath: string;
    utilityState: { enabled: boolean; themeMode: 'light' | 'dark'; inspectorOpen: boolean; devToolsOpen: boolean };
    profile: { label: string; initials: string; path: string };
    menuOpen: boolean;
    closeMenu(): void;
  };
}

describe('app-kit/app/createMediaAppBoot', () => {
  it('keeps services() 100% DOM-free, calls getShellElements() once in mount(), and makes telemetry opt-in', async () => {
    const phases: string[] = [];
    const loadedViews: string[] = [];
    const ensuredComponents: string[] = [];
    let getShellElementsCalls = 0;

    const coreIds = CORE_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
      coreIds.map((id) => [
        id,
        async () => {
          loadedViews.push(id);
          return { mount: () => {} };
        },
      ]),
    );
    const holder: object = { coreMap, ext: {} };
    const registry = createTieredViewRegistry({
      core: Reflect.get(holder, 'coreMap') as Record<CoreAppViewId, LazyViewLoader>,
      loadExtended: async () => Reflect.get(holder, 'ext') as Record<ExtendedAppViewId, LazyViewLoader>,
    });

    const routes = bindRouteLoaders(compileRoutes(CORE_ROUTE_SLICES), registry, {
      ensureComponentsForView: async (view) => { ensuredComponents.push(view); },
    });

    const viewHostRaw = { children: [], setAttribute: () => {}, classList: { add: () => {} } };
    const mainRaw = { setAttribute: () => {}, removeAttribute: () => {} };
    const shellRaw = {
      setAttribute: () => {},
      querySelectorAll: () => [],
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    const domHolder: object = { viewHostRaw, mainRaw, shellRaw };

    let servicesHasSpatialNav = true;
    let opsSignalsInServices: unknown = 'unset';
    let mountedSpatialNav: unknown = null;

    const pipeline = createMediaAppBoot<TestEnv>({
      appName: 'test-media-app',
      routes,
      navItems: [{ path: '/', label: 'Home' }, { path: '/browse', label: 'Browse' }],
      env: () => ({
        viewHostEl: Reflect.get(domHolder, 'viewHostRaw'),
        mainEl: Reflect.get(domHolder, 'mainRaw'),
        shellEl: Reflect.get(domHolder, 'shellRaw'),
        navEl: {
          layout: 'top-bar',
          collapsible: false,
          items: [],
          activePath: '/',
          utilityState: { enabled: false, themeMode: 'dark', inspectorOpen: false, devToolsOpen: false },
          profile: { label: '', initials: '', path: '' },
          menuOpen: false,
          closeMenu() {},
        },
      }),
      getShellElements: (env) => {
        getShellElementsCalls += 1;
        assert.equal(phases.includes('services'), true);
        return env ?? {};
      },
      getTargetDocument: () => null,
      onPhase: (entry) => { phases.push(entry.phase); },
      start: ({ services, mounted }) => {
        assert.ok(services);
        assert.ok(mounted);
        servicesHasSpatialNav = 'spatialNav' in services;
        opsSignalsInServices = services.opsSignals;
        mountedSpatialNav = mounted.spatialNav;
      },
    });

    const ctx = await pipeline.boot();
    assert.equal(getShellElementsCalls, 1);
    assert.equal(servicesHasSpatialNav, false);
    assert.equal(opsSignalsInServices, null);
    assert.ok(mountedSpatialNav);
    assert.deepEqual(loadedViews, ['home']);
    assert.deepEqual(ensuredComponents, ['home']);

    ctx.dispose();
  });

  it('wires opt-in createTelemetry into services and mount without hardcoded memory singletons', async () => {
    const recordedRoutes: string[] = [];
    const coreIds = CORE_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
      coreIds.map((id) => [id, async () => ({ mount: () => {} })]),
    );
    const holder: object = { coreMap, ext: {} };
    const registry = createTieredViewRegistry({
      core: Reflect.get(holder, 'coreMap') as Record<CoreAppViewId, LazyViewLoader>,
      loadExtended: async () => Reflect.get(holder, 'ext') as Record<ExtendedAppViewId, LazyViewLoader>,
    });

    const routes = bindRouteLoaders(compileRoutes(CORE_ROUTE_SLICES), registry);
    let telemetryCalls = 0;

    const pipeline = createMediaAppBoot({
      appName: 'telemetry-app',
      routes,
      navItems: [{ path: '/', label: 'Home' }],
      getShellElements: () => ({}),
      getTargetDocument: () => null,
      createTelemetry: ({ appName, targetId }) => {
        telemetryCalls += 1;
        assert.equal(appName, 'telemetry-app');
        assert.equal(targetId, 'desktop-web');
        return {
          opsSignals: {
            recordRouteView: (r) => { recordedRoutes.push(r); },
            recordMemorySnapshot: () => {},
          },
          getMountedCount: () => 3,
          getReclaimedCount: () => 1,
        };
      },
      start: async ({ mounted }) => {
        await mounted?.shell.renderRoute({ view: 'home', route: '/', ctx: {} });
      },
    });

    const ctx = await pipeline.boot();
    assert.equal(telemetryCalls, 1);
    assert.deepEqual(recordedRoutes, ['/']);
    ctx.dispose();
  });
});
