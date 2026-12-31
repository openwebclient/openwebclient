import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  APP_VIEW_ID,
  CORE_APP_ROUTES,
  createTieredViewRegistry,
  type CoreAppViewId,
  type ExtendedAppViewId,
  type LazyViewLoader,
} from '../../routing/index.ts';
import { createClientRouter } from '@build-once-spa/client-router';
import { createEventBus } from '@openwebclient/core';
import { createOpenClientApp } from '../createOpenClientApp.ts';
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

    const coreIds = Object.values(APP_VIEW_ID).filter((id): id is CoreAppViewId => CORE_APP_ROUTES.some((r) => r.view === id));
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

    const recordedRoutes: string[] = [];
    const shell = mountOpenClientShell({
      viewHostEl,
      mainEl,
      navEl,
      navItems: [{ path: '/', label: 'Home' }, { path: '/browse', label: 'Browse' }],
      viewRegistry: registry,
      opsSignals: {
        recordRouteView: (r) => { recordedRoutes.push(r); },
        recordMemorySnapshot: () => {},
      },
      onUtilityState: () => ({ themeMode: 'light', inspectorOpen: true, devToolsOpen: false, profileName: 'Alice' }),
    });

    // Start slow browse render, then supersede immediately with home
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

  it('wires createStandardComponentRegistry, createStandardShellEventBinder, and createOpenClientApp', async () => {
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

    const eventBus = createEventBus();
    const router = createClientRouter({
      eventBus,
      routes: [{ path: '/', view: 'home' }, { path: '/browse', view: 'browse' }],
      runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
    });
    const coreIds = Object.values(APP_VIEW_ID).filter((id): id is CoreAppViewId => CORE_APP_ROUTES.some((r) => r.view === id));
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(coreIds.map((id) => [id, async () => () => {}]));
    const coreHolder: object = { coreMap };
    const extHolder: object = { m: {} };

    const app = createOpenClientApp({
      router,
      viewRegistry: createTieredViewRegistry({
        core: Reflect.get(coreHolder, 'coreMap'),
        loadExtended: async () => Reflect.get(extHolder, 'm'),
      }),
      createViewContext: ({ view }) => ({ view }),
    });
    await app.start();
    assert.equal(app.shell.getActiveView(), 'home');
    app.dispose();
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
    const coreIds = Object.values(APP_VIEW_ID).filter((id): id is CoreAppViewId => CORE_APP_ROUTES.some((r) => r.view === id));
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

    const viewHostEl: HTMLElement = Reflect.get(holder, 'viewHostRaw');
    const mainEl: HTMLElement = Reflect.get(holder, 'mainRaw');
    const shell = mountOpenClientShell({
      viewHostEl,
      mainEl,
      navEl,
      routes: CORE_APP_ROUTES,
      viewRegistry: registry,
      ensureComponentsForView: async (v) => { ensuredComponents.push(v); },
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
      routes: CORE_APP_ROUTES,
      viewRegistry: createTieredViewRegistry({
        core: Reflect.get(rejCoreHolder, 'm'),
        loadExtended: async () => emptyExt,
      }),
      ensureComponentsForView: async () => { throw new Error('comp fail'); },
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
