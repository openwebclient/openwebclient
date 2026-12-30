import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSpaBootPipeline, type BootPhase } from '@build-once-spa/app-boot';
import { createMediaBootPreset } from '../createMediaBootPreset.ts';
import { createMediaSpaBootPipeline } from '../createMediaSpaBootPipeline.ts';
import type { AppNavItem, AppRouteMeta, AppViewId, TieredViewRegistry } from '../../routing/index.ts';
import type { ShellSideNavLike } from '../types.ts';

interface TestEnv {
  readonly label: string;
  readonly navEl: ShellSideNavLike;
}

const createMockNavEl = (): ShellSideNavLike => ({
  layout: 'sidebar',
  collapsible: true,
  items: [],
  activePath: '/',
  utilityState: { enabled: false, themeMode: 'dark', inspectorOpen: false, devToolsOpen: false },
  profile: { label: '', initials: '', path: '/profiles' },
  menuOpen: false,
  closeMenu: () => {},
});

describe('createMediaSpaBootPipeline', () => {
  it('runs env -> prepare -> services -> mount -> preloadRoute -> start -> dispose and forwards ctx.env', async () => {
    const phases: BootPhase[] = [];
    const order: string[] = [];
    const leaveCalls: Array<{ prev: AppViewId; next: AppViewId; envLabel: string | undefined }> = [];
    const utilityCalls: Array<{ view: AppViewId; envLabel: string | undefined }> = [];
    const mockNavEl = createMockNavEl();

    const routes: ReadonlyArray<AppRouteMeta<AppViewId>> = [
      { path: '/', view: 'home', label: 'Home' },
      { path: '/search', view: 'search', label: 'Search' },
    ];
    const navItems: ReadonlyArray<AppNavItem> = [{ path: '/', label: 'Home' }];
    const viewRegistry: TieredViewRegistry<unknown> = {
      getCached: () => null,
      load: async (view) => {
        order.push(`view:load:${view}`);
        return { mount: () => {}, update: () => {} };
      },
    };

    const pipeline = createMediaSpaBootPipeline<TestEnv>({
      appName: 'test-single-boot-app',
      routes,
      navItems,
      viewRegistry,
      env: () => {
        order.push('env');
        return { label: 'workbench-env', navEl: mockNavEl };
      },
      registerShellComponents: async () => {
        order.push('prepare:shell');
      },
      initTheme: () => {
        order.push('prepare:theme');
      },
      getShellElements: (env) => ({ navEl: env?.navEl ?? null }),
      getTargetDocument: () => null,
      ensureComponentsForView: async (view) => {
        order.push(`preload:components:${view}`);
      },
      onPreloadView: async (view) => {
        order.push(`preload:hook:${view}`);
      },
      onLeaveView: (prev, next, env) => {
        leaveCalls.push({ prev, next, envLabel: env?.label });
      },
      onUtilityState: (opts, env) => {
        utilityCalls.push({ view: opts.view, envLabel: env?.label });
        return env ? { profileName: env.label } : undefined;
      },
      onPhase: (entry) => {
        phases.push(entry.phase);
      },
      start: async ({ env, mounted }) => {
        order.push(`start:${env?.label ?? 'none'}`);
        assert.ok(mounted);
        await mounted.shell.renderRoute({ view: 'home', route: '/', ctx: {} });
        await mounted.shell.renderRoute({ view: 'search', route: '/search', ctx: {} });
      },
      dispose: () => {
        order.push('dispose:hook');
      },
    });

    const handle = await pipeline.boot();
    assert.equal(handle.env?.label, 'workbench-env');
    assert.deepEqual(phases, ['env', 'prepare', 'services', 'mount', 'preloadRoute', 'start']);
    assert.deepEqual(order, [
      'env',
      'prepare:shell',
      'prepare:theme',
      'preload:components:home',
      'view:load:home',
      'preload:hook:home',
      'start:workbench-env',
      'preload:components:home',
      'view:load:home',
      'preload:components:search',
      'view:load:search',
    ]);
    assert.deepEqual(utilityCalls, [
      { view: 'home', envLabel: 'workbench-env' },
      { view: 'search', envLabel: 'workbench-env' },
    ]);
    assert.deepEqual(leaveCalls, [
      { prev: 'home', next: 'search', envLabel: 'workbench-env' },
    ]);

    await handle.dispose();
    assert.equal(handle.isDisposed(), true);
    assert.ok(order.includes('dispose:hook'));
  });

  it('preserves backwards compatibility for createMediaBootPreset with 2-arg onLeaveView and 1-arg onUtilityState', async () => {
    const leaveViews: AppViewId[] = [];
    const utilityViews: AppViewId[] = [];
    const mockNavEl = createMockNavEl();

    const routes: ReadonlyArray<AppRouteMeta<AppViewId>> = [
      { path: '/', view: 'home', label: 'Home' },
      { path: '/search', view: 'search', label: 'Search' },
    ];
    const viewRegistry: TieredViewRegistry<unknown> = {
      getCached: () => null,
      load: async () => ({ mount: () => {}, update: () => {} }),
    };

    const preset = createMediaBootPreset({
      appName: 'legacy-preset-app',
      routes,
      navItems: [{ path: '/', label: 'Home' }],
      viewRegistry,
      getShellElements: () => ({ navEl: mockNavEl }),
      getTargetDocument: () => null,
      onLeaveView: (prev) => {
        leaveViews.push(prev);
      },
      onUtilityState: (opts) => {
        utilityViews.push(opts.view);
      },
    });

    const pipeline = createSpaBootPipeline({
      ...preset,
      start: async ({ mounted }) => {
        await mounted?.shell.renderRoute({ view: 'home', route: '/', ctx: {} });
        await mounted?.shell.renderRoute({ view: 'search', route: '/search', ctx: {} });
      },
    });

    const handle = await pipeline.boot();
    assert.deepEqual(utilityViews, ['home', 'search']);
    assert.deepEqual(leaveViews, ['home']);
    await handle.dispose();
  });
});
