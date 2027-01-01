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
    layout: 'top-bar' | 'rail';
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
        return env;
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
        await mounted.shell.renderRoute({ view: 'home', route: '/', ctx: {} });
      },
    });

    const ctx = await pipeline.boot();
    assert.equal(telemetryCalls, 1);
    assert.deepEqual(recordedRoutes, ['/']);
    ctx.dispose();
  });

  it('never accesses getTargetDocument or binds DOM listeners before mount()', async () => {
    const phases: string[] = [];
    let getTargetDocumentCalls = 0;
    const listenerCounts = new Map<string, number>();
    const rawTargetDoc: EventTarget = {
      addEventListener: (type: string) => {
        assert.equal(phases.includes('services'), true);
        assert.equal(phases.includes('mount'), false);
        listenerCounts.set(type, (listenerCounts.get(type) ?? 0) + 1);
      },
      removeEventListener: (type: string) => {
        listenerCounts.set(type, Math.max(0, (listenerCounts.get(type) ?? 0) - 1));
      },
      dispatchEvent: () => true,
    };
    const docHolder: object = { rawTargetDoc };
    const targetDoc: Document = Reflect.get(docHolder, 'rawTargetDoc');

    const makeRegistry = () =>
      createTieredViewRegistry({
        core: {
          home: async () => ({ mount: () => {} }),
          browse: async () => ({ mount: () => {} }),
          details: async () => ({ mount: () => {} }),
          player: async () => ({ mount: () => {} }),
          watchlist: async () => ({ mount: () => {} }),
          'open-media': async () => ({ mount: () => {} }),
          search: async () => ({ mount: () => {} }),
          profiles: async () => ({ mount: () => {} }),
          settings: async () => ({ mount: () => {} }),
        },
        loadExtended: async () => ({}),
      });
    const routes = bindRouteLoaders(compileRoutes(CORE_ROUTE_SLICES), makeRegistry());

    const pipeline = createMediaAppBoot({
      appName: 'dom-free-services-app',
      routes,
      navItems: [{ path: '/', label: 'Home' }],
      getShellElements: () => ({}),
      getTargetDocument: () => {
        getTargetDocumentCalls += 1;
        assert.equal(phases.includes('services'), true);
        assert.equal(phases.includes('mount'), false);
        return targetDoc;
      },
      onPhase: (entry) => {
        phases.push(entry.phase);
        if (entry.phase === 'services') {
          assert.equal(getTargetDocumentCalls, 0);
          assert.equal(listenerCounts.size, 0);
        }
      },
    });

    const ctx = await pipeline.boot();
    assert.equal(getTargetDocumentCalls, 1);
    assert.ok(listenerCounts.size > 0);
    await ctx.dispose();
    for (const count of listenerCounts.values()) {
      assert.equal(count, 0);
    }
  });

  it('carries services.telemetry cleanly across phases and isolates multiple boot()/dispose() cycles', async () => {
    const routes = bindRouteLoaders(
      compileRoutes(CORE_ROUTE_SLICES),
      createTieredViewRegistry({
        core: {
          home: async () => ({ mount: () => {} }),
          browse: async () => ({ mount: () => {} }),
          details: async () => ({ mount: () => {} }),
          player: async () => ({ mount: () => {} }),
          watchlist: async () => ({ mount: () => {} }),
          'open-media': async () => ({ mount: () => {} }),
          search: async () => ({ mount: () => {} }),
          profiles: async () => ({ mount: () => {} }),
          settings: async () => ({ mount: () => {} }),
        },
        loadExtended: async () => ({}),
      }),
    );

    let cycle = 0;
    const recordedByCycle: string[][] = [[], []];
    const pipeline = createMediaAppBoot({
      appName: 'multi-cycle-app',
      routes,
      navItems: [{ path: '/', label: 'Home' }],
      getShellElements: () => ({}),
      getTargetDocument: () => null,
      createTelemetry: () => {
        const idx = cycle++;
        return {
          opsSignals: {
            recordRouteView: (r) => { recordedByCycle[idx]?.push(r); },
            recordMemorySnapshot: () => {},
          },
        };
      },
      start: async ({ services, mounted }) => {
        assert.ok(services.telemetry);
        assert.equal(services.opsSignals, services.telemetry.opsSignals);
        await mounted.shell.renderRoute({ view: 'home', route: '/', ctx: {} });
      },
    });

    const first = await pipeline.boot();
    first.dispose();
    const second = await pipeline.boot();
    second.dispose();

    assert.deepEqual(recordedByCycle[0], ['/']);
    assert.deepEqual(recordedByCycle[1], ['/']);
  });

  it('preserves strict TView typing across onLeaveView, onUtilityState, and getActiveView()', async () => {
    type StrictCoreView = CoreAppViewId;
    const coreRoutes = bindRouteLoaders(
      compileRoutes(CORE_ROUTE_SLICES),
      createTieredViewRegistry({
        core: {
          home: async () => ({ mount: () => {} }),
          browse: async () => ({ mount: () => {} }),
          details: async () => ({ mount: () => {} }),
          player: async () => ({ mount: () => {} }),
          watchlist: async () => ({ mount: () => {} }),
          'open-media': async () => ({ mount: () => {} }),
          search: async () => ({ mount: () => {} }),
          profiles: async () => ({ mount: () => {} }),
          settings: async () => ({ mount: () => {} }),
        },
        loadExtended: async () => ({}),
      }),
    );

    const leavePairs: Array<[StrictCoreView, StrictCoreView]> = [];
    const utilityViews: StrictCoreView[] = [];
    let activeView: StrictCoreView | null = null;

    const pipeline = createMediaAppBoot<undefined, unknown, StrictCoreView>({
      appName: 'tview-strict-app',
      routes: coreRoutes,
      navItems: [{ path: '/', label: 'Home' }, { path: '/browse', label: 'Browse' }],
      getShellElements: () => ({}),
      getTargetDocument: () => null,
      onLeaveView: (prev: StrictCoreView, next: StrictCoreView) => {
        leavePairs.push([prev, next]);
      },
      onUtilityState: (opts) => {
        const view: StrictCoreView = opts.view;
        utilityViews.push(view);
      },
      start: async ({ mounted }) => {
        assert.ok(mounted);
        await mounted.shell.renderRoute({ view: 'home', route: '/', ctx: {} });
        await mounted.shell.renderRoute({ view: 'browse', route: '/browse', ctx: {} });
        activeView = mounted.shell.getActiveView();
      },
    });

    const ctx = await pipeline.boot();
    assert.deepEqual(leavePairs, [['home', 'browse']]);
    assert.equal(activeView, 'browse');
    assert.deepEqual(utilityViews, []);
    ctx.dispose();
  });

  it('runs composePrepareSteps sequentially and passes non-optional ctx into onPreloadView', async () => {
    const order: string[] = [];
    const routes = bindRouteLoaders(
      compileRoutes(CORE_ROUTE_SLICES),
      createTieredViewRegistry({
        core: {
          home: async () => ({ mount: () => {} }),
          browse: async () => ({ mount: () => {} }),
          details: async () => ({ mount: () => {} }),
          player: async () => ({ mount: () => {} }),
          watchlist: async () => ({ mount: () => {} }),
          'open-media': async () => ({ mount: () => {} }),
          search: async () => ({ mount: () => {} }),
          profiles: async () => ({ mount: () => {} }),
          settings: async () => ({ mount: () => {} }),
        },
        loadExtended: async () => ({}),
      }),
    );

    const pipeline = createMediaAppBoot({
      appName: 'prepare-preload-app',
      routes,
      navItems: [{ path: '/', label: 'Home' }],
      registerShellComponents: async () => {
        await Promise.resolve();
        order.push('registerShellComponents');
      },
      initTheme: () => {
        order.push('initTheme');
      },
      getShellElements: () => ({}),
      getTargetDocument: () => null,
      onPreloadView: (view, ctx) => {
        assert.equal(typeof ctx.services.router.resolveCurrent, 'function');
        assert.equal(typeof ctx.mounted.shell.renderRoute, 'function');
        order.push(`preload:${view}`);
      },
    });

    const handle = await pipeline.boot();
    assert.deepEqual(order, ['registerShellComponents', 'initTheme', 'preload:home']);
    await handle.dispose();
  });
});
