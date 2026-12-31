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
import { mountOpenClientShell } from '../mountOpenClientShell.ts';
import { createStandardComponentRegistry } from '../standardComponentRegistry.ts';
import { createStandardShellEventBinder } from '../standardShellEventBinder.ts';

describe('app-kit/app/mountOpenClientShell', () => {
  it('renders views into dynamic viewHost, guards stale async renders, and cleans up on unmount', async () => {
    const attrs: Record<string, string> = {};
    const children: unknown[] = [];
    const viewHostRaw = {
      children,
      setAttribute: (k: string, v: string) => { attrs[k] = v; },
    };
    const viewHostHolder: object = { viewHostRaw };
    const viewHostEl: HTMLElement = Reflect.get(viewHostHolder, 'viewHostRaw');

    const mainAttrs: Record<string, string> = {};
    const mainRaw = {
      setAttribute: (k: string, v: string) => { mainAttrs[k] = v; },
    };
    const mainHolder: object = { mainRaw };
    const mainEl: HTMLElement = Reflect.get(mainHolder, 'mainRaw');

    const navEl = {
      layout: 'top-bar' as const,
      collapsible: false,
      items: [] as Array<{ path: string; label: string }>,
      activePath: '/',
      utilityState: { enabled: false, themeMode: 'dark' as const, inspectorOpen: false, devToolsOpen: false },
      profile: { label: '', initials: '', path: '' },
      menuOpen: false,
      closeMenu() {},
    };

    const mountedViews: string[] = [];
    const unmountedViews: string[] = [];
    let releaseSlowBrowse!: () => void;

    const coreIds = CORE_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
      coreIds.map((id) => [
        id,
        async () => {
          if (id === 'browse') {
            await new Promise<void>((resolve) => { releaseSlowBrowse = resolve; });
          }
          return {
            mount: () => { mountedViews.push(id); },
            unmount: () => { unmountedViews.push(id); },
          };
        },
      ]),
    );
    const coreHolder: object = { coreMap };
    const core: Record<CoreAppViewId, LazyViewLoader> = Reflect.get(coreHolder, 'coreMap');
    const extHolder: object = { m: {} };
    const emptyExt: Record<ExtendedAppViewId, LazyViewLoader> = Reflect.get(extHolder, 'm');

    const registry = createTieredViewRegistry({
      core,
      loadExtended: async () => emptyExt,
    });
    const routes = bindRouteLoaders(compileRoutes(CORE_ROUTE_SLICES), registry);

    const recordedRoutes: string[] = [];
    const shell = mountOpenClientShell({
      viewHostEl,
      mainEl,
      navEl,
      navItems: [{ path: '/', label: 'Home' }, { path: '/browse', label: 'Browse' }],
      routes,
      opsSignals: {
        recordRouteView: (r) => { recordedRoutes.push(r); },
        recordMemorySnapshot: () => {},
      },
      onUtilityState: () => ({ themeMode: 'light', inspectorOpen: true, devToolsOpen: false, profileName: 'Alice' }),
    });

    const slowTask = shell.renderRoute({ view: 'browse', route: '/browse', ctx: {} });
    await shell.renderRoute({ view: 'home', route: '/', ctx: {} });
    releaseSlowBrowse();
    await slowTask;

    assert.deepEqual(mountedViews, ['home']);
    assert.equal(shell.getActiveView(), 'home');
    assert.equal(attrs['data-panel'], 'home');
    assert.equal(mainAttrs['data-active-view'], 'home');
    assert.equal(mainAttrs['data-layout-variant'], 'cinema-bleed');
    assert.equal(navEl.activePath, '/');
    assert.equal(navEl.utilityState.themeMode, 'light');
    assert.equal(navEl.profile.label, 'Alice');
    assert.deepEqual(recordedRoutes, ['/browse', '/']);

    shell.unmount();
    assert.deepEqual(unmountedViews, ['home']);
    assert.equal(shell.getActiveView(), null);
  });

  it('wires createStandardComponentRegistry and createStandardShellEventBinder', async () => {
    const loaders = {
      shell: async () => [],
      discovery: async () => [],
      player: async () => [],
      account: async () => [],
      live: async () => [],
      books: async () => [],
      music: async () => [],
      admin: async () => [],
    };
    const compRegistry = createStandardComponentRegistry({
      loaders,
      tagGroupMap: { 'sbc-hero': 'discovery' },
    });
    assert.equal(typeof compRegistry.areComponentsLoadedForView('home'), 'boolean');
    await compRegistry.ensureComponentsForView('home');

    const navigated: string[] = [];
    const utilities: string[] = [];
    const listeners = new Map<string, Set<EventListener>>();
    const target: EventTarget = {
      addEventListener: (type, fn) => {
        if (!listeners.has(type)) listeners.set(type, new Set());
        if (typeof fn === 'function') listeners.get(type)?.add(fn);
      },
      removeEventListener: (type, fn) => {
        if (typeof fn === 'function') listeners.get(type)?.delete(fn);
      },
      dispatchEvent: (ev) => {
        for (const fn of listeners.get(ev.type) ?? []) fn(ev);
        return true;
      },
    };

    const binderHandle = createStandardShellEventBinder({
      rootContainer: target,
      windowTarget: target,
      router: { navigate: (p) => { navigated.push(p); }, getCurrent: () => ({ path: '/' }) },
      onUtilityAction: (a) => { utilities.push(a); },
    });
    target.dispatchEvent(new CustomEvent('sbc-navigate', { detail: { path: '/browse' } }));
    target.dispatchEvent(new CustomEvent('sbc-utility-action', { detail: { action: 'toggle-theme' } }));
    assert.deepEqual(navigated, ['/browse']);
    assert.deepEqual(utilities, ['toggle-theme']);
    binderHandle.unbind();
  });

  it('RFC-005 §4.7: never flips data-active-view, data-layout-variant, or data-panel before loadView() resolves', async () => {
    const attrs: Record<string, string> = {};
    const mainAttrs: Record<string, string> = {};
    const viewHostRaw = { children: [], setAttribute: (k: string, v: string) => { attrs[k] = v; } };
    const mainRaw = {
      setAttribute: (k: string, v: string) => { mainAttrs[k] = v; },
      removeAttribute: (k: string) => { delete mainAttrs[k]; },
    };
    const holder: object = { viewHostRaw, mainRaw, ext: {} };

    let releaseBrowse!: () => void;
    let rejectSearch!: (err: Error) => void;
    const coreIds = CORE_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
      coreIds.map((id) => [
        id,
        async () => {
          if (id === 'browse') await new Promise<void>((r) => { releaseBrowse = r; });
          if (id === 'search') await new Promise<void>((_r, rej) => { rejectSearch = rej; });
          return { mount: () => {} };
        },
      ]),
    );
    const coreHolder: object = { coreMap };
    const registry = createTieredViewRegistry({
      core: Reflect.get(coreHolder, 'coreMap') as Record<CoreAppViewId, LazyViewLoader>,
      loadExtended: async () => Reflect.get(holder, 'ext') as Record<ExtendedAppViewId, LazyViewLoader>,
    });

    const shell = mountOpenClientShell({
      viewHostEl: Reflect.get(holder, 'viewHostRaw'),
      mainEl: Reflect.get(holder, 'mainRaw'),
      routes: bindRouteLoaders(compileRoutes(CORE_ROUTE_SLICES), registry),
    });

    await shell.renderRoute({ view: 'home', route: '/', ctx: {} });
    assert.equal(mainAttrs['data-active-view'], 'home');
    assert.equal(mainAttrs['data-layout-variant'], 'cinema-bleed');
    assert.equal(attrs['data-panel'], 'home');

    const pendingBrowse = shell.renderRoute({ view: 'browse', route: '/browse', ctx: {} });
    await Promise.resolve();
    // Before loadView() resolves, attributes MUST remain on 'home'
    assert.equal(mainAttrs['data-active-view'], 'home');
    assert.equal(mainAttrs['data-layout-variant'], 'cinema-bleed');
    assert.equal(attrs['data-panel'], 'home');

    releaseBrowse();
    await pendingBrowse;
    // After loadView() resolves, all three flip atomically
    assert.equal(mainAttrs['data-active-view'], 'browse');
    assert.equal(mainAttrs['data-layout-variant'], 'catalog-grid');
    assert.equal(attrs['data-panel'], 'browse');

    const failingSearch = shell.renderRoute({ view: 'search', route: '/search', ctx: {} });
    await Promise.resolve();
    assert.equal(mainAttrs['data-active-view'], 'browse');
    assert.equal(attrs['data-panel'], 'browse');
    rejectSearch(new Error('search chunk failed'));
    await failingSearch;
    assert.notEqual(mainAttrs['data-active-view'], 'search');
    assert.notEqual(attrs['data-panel'], 'search');
    shell.unmount();
  });

  it('commits route attributes atomically on view mount, sets delayed data-route-loading, and prefetches on hover/focus intent', async () => {
    const attrs: Record<string, string> = {};
    const mainAttrs: Record<string, string> = {};
    const viewHostRaw = { children: [], setAttribute: (k: string, v: string) => { attrs[k] = v; } };
    const mainRaw = {
      setAttribute: (k: string, v: string) => { mainAttrs[k] = v; },
      removeAttribute: (k: string) => { delete mainAttrs[k]; },
    };
    const navTarget = new EventTarget();
    const holder: object = { r: navTarget, m: {}, viewHostRaw, mainRaw };
    const shadowRoot: ShadowRoot = Reflect.get(holder, 'r');
    const navEl = {
      layout: 'top-bar' as const,
      collapsible: false,
      items: [] as Array<{ path: string; label: string }>,
      activePath: '/',
      utilityState: { enabled: false, themeMode: 'dark' as const, inspectorOpen: false, devToolsOpen: false },
      profile: { label: '', initials: '', path: '' },
      menuOpen: false,
      closeMenu() {},
      shadowRoot,
    };

    let releaseBrowse!: () => void;
    const loadedViews: string[] = [];
    const ensuredComponents: string[] = [];
    const coreIds = CORE_ROUTE_SLICES.filter((s) => s.tier === ROUTE_TIER.CORE).map((s) => s.id);
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(
      coreIds.map((id) => [
        id,
        async () => {
          loadedViews.push(id);
          if (id === 'browse') await new Promise<void>((r) => { releaseBrowse = r; });
          return { mount: () => {} };
        },
      ]),
    );
    const coreHolder: object = { coreMap };
    const core: Record<CoreAppViewId, LazyViewLoader> = Reflect.get(coreHolder, 'coreMap');
    const emptyExt: Record<ExtendedAppViewId, LazyViewLoader> = Reflect.get(holder, 'm');
    const registry = createTieredViewRegistry({
      core,
      loadExtended: async () => emptyExt,
    });

    const routes = bindRouteLoaders(compileRoutes(CORE_ROUTE_SLICES), registry, {
      ensureComponentsForView: async (v) => { ensuredComponents.push(v); },
    });

    const viewHostEl: HTMLElement = Reflect.get(holder, 'viewHostRaw');
    const mainEl: HTMLElement = Reflect.get(holder, 'mainRaw');
    const shell = mountOpenClientShell({
      viewHostEl,
      mainEl,
      navEl,
      routes,
    });

    await shell.renderRoute({ view: 'home', route: '/', ctx: {} });
    assert.equal(mainAttrs['data-active-view'], 'home');

    const pending = shell.renderRoute({ view: 'browse', route: '/browse', ctx: {} });
    assert.equal(navEl.activePath, '/browse');
    assert.equal(mainAttrs['data-active-view'], 'home');
    assert.equal(attrs['data-panel'], 'home');

    await new Promise((r) => setTimeout(r, 140));
    assert.equal(mainAttrs['data-route-loading'], 'true');

    releaseBrowse();
    await pending;
    assert.equal(mainAttrs['data-active-view'], 'browse');
    assert.equal(attrs['data-panel'], 'browse');
    assert.equal(mainAttrs['data-route-loading'], undefined);

    const dispatchIntent = (type: string, path: string): void => {
      const ev = new Event(type, { bubbles: true });
      Object.defineProperty(ev, 'target', {
        value: { closest: (sel: string) => (sel === 'button[data-path]' ? { getAttribute: (k: string) => (k === 'data-path' ? path : null) } : null) },
      });
      navTarget.dispatchEvent(ev);
    };

    dispatchIntent('mouseover', '/search');
    await Promise.resolve();
    assert.equal(loadedViews.includes('search'), true);
    assert.equal(ensuredComponents.includes('search'), true);

    const rejCoreHolder: object = { m: { ...coreMap, watchlist: async () => { throw new Error('prefetch fail'); } } };
    const rejectingShell = mountOpenClientShell({
      viewHostEl,
      mainEl,
      navEl,
      routes: bindRouteLoaders(
        compileRoutes(CORE_ROUTE_SLICES),
        createTieredViewRegistry({
          core: Reflect.get(rejCoreHolder, 'm'),
          loadExtended: async () => emptyExt,
        }),
        { ensureComponentsForView: async () => { throw new Error('comp fail'); } },
      ),
    });
    dispatchIntent('mouseover', '/watchlist');
    await Promise.resolve();
    rejectingShell.unmount();

    shell.unmount();
    dispatchIntent('focusin', '/library');
    await Promise.resolve();
    assert.equal(loadedViews.includes('library'), false);
  });
});
