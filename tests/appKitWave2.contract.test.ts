import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createClientRouter } from '@build-once-spa/client-router';
import {
  createOpenClientApp,
  createStandardComponentRegistry,
  createStandardShellEventBinder,
  mountOpenClientShell,
} from '@openwebclient/app-kit/app';
import { createLazyPlaybackController, type LazyPlaybackBaseState, type LazyPlaybackEngineLike } from '@openwebclient/app-kit/player';
import {
  ALL_APP_ROUTES,
  APP_PATHS,
  APP_ROUTE_MANIFEST,
  APP_VIEW_ID,
  CORE_APP_ROUTES,
  createTieredViewRegistry,
  extendAppRoutes,
  needsPlaybackEngine,
  resolveNavPath,
  type CoreAppViewId,
  type ExtendedAppViewId,
  type LazyViewLoader,
} from '@openwebclient/app-kit/routing';
import { SHARED_ROUTE_COPY } from '@openwebclient/app-kit/routing/copy';
import {
  createAppOpsSignalsClient,
  createShellKeyHandler,
  selectNotifications,
  selectPlayerState,
  selectPlayerStatus,
  selectSettings,
  selectStoreSnapshot,
  selectWatchlist,
} from '@openwebclient/app-kit/shell';
import { createEventBus, createReactiveStore } from '@openwebclient/core';

interface TestState extends LazyPlaybackBaseState {
  readonly positionSec: number;
}

const IDLE: TestState = { item: null, status: 'idle', upNextItem: null, positionSec: 0 };

describe('app-kit Wave 2 public package contract', () => {
  it('exercises APP_PATHS, SHARED_ROUTE_COPY, APP_ROUTE_MANIFEST, and createTieredViewRegistry via dist exports', async () => {
    assert.equal(Object.keys(APP_ROUTE_MANIFEST).length, 39);
    assert.equal(Object.keys(SHARED_ROUTE_COPY).length, 39);
    assert.equal(needsPlaybackEngine('player'), true);
    assert.equal(resolveNavPath(ALL_APP_ROUTES, '/library/anime', false), '/browse');
    assert.ok(extendAppRoutes([{ path: '/custom-ext', view: 'custom-ext' }]).some((r) => r.path === '/custom-ext'));

    const built = [
      APP_PATHS.home(), APP_PATHS.browse(), APP_PATHS.library('a'), APP_PATHS.details('b'),
      APP_PATHS.player(), APP_PATHS.player('c'), APP_PATHS.watch('d'), APP_PATHS.liveTv(),
      APP_PATHS.comics(), APP_PATHS.reader(), APP_PATHS.reader('e', 2), APP_PATHS.watchlist(),
      APP_PATHS.openMedia(), APP_PATHS.search(), APP_PATHS.profiles(), APP_PATHS.settings(),
      APP_PATHS.libraries(), APP_PATHS.music(), APP_PATHS.photos(), APP_PATHS.downloads(),
      APP_PATHS.history(), APP_PATHS.lists(), APP_PATHS.calendar(), APP_PATHS.cast(),
      APP_PATHS.community('f'), APP_PATHS.syncplay(), APP_PATHS.liveCountdown('g'), APP_PATHS.endSlate(),
      APP_PATHS.auth(), APP_PATHS.profileCustomize(), APP_PATHS.plans(), APP_PATHS.onboarding(),
      APP_PATHS.migration(), APP_PATHS.softRegister(), APP_PATHS.tos(), APP_PATHS.servers(),
      APP_PATHS.admin(), APP_PATHS.wizard(), APP_PATHS.metadata('h'), APP_PATHS.forceUpdate(),
      APP_PATHS.sessionExpired(), APP_PATHS.error(),
    ];
    assert.ok(built.every((p) => p.startsWith('/')));

    const coreIds = Object.values(APP_VIEW_ID).filter((id): id is CoreAppViewId => CORE_APP_ROUTES.some((r) => r.view === id));
    const extIds = Object.values(APP_VIEW_ID).filter((id): id is ExtendedAppViewId => !coreIds.some((c) => c === id));
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(coreIds.map((id) => [id, async () => () => {}]));
    const extMap: Record<string, LazyViewLoader> = Object.fromEntries(extIds.map((id) => [id, async () => ({ mount() {}, unmount() {} })]));
    const coreHolder: object = { coreMap };
    const extHolder: object = { extMap };

    const registry = createTieredViewRegistry({
      core: Reflect.get(coreHolder, 'coreMap'),
      loadExtended: async () => Reflect.get(extHolder, 'extMap'),
    });
    await registry.load('home');
    await registry.load('admin');
    assert.ok(registry.getCached('home'));
    assert.ok(registry.getCached('admin'));
  });

  it('exercises createLazyPlaybackController, shell primitives, and @openwebclient/app-kit/app via dist exports', async () => {
    const mkEngine = (): LazyPlaybackEngineLike<TestState> => {
      let state: TestState = { ...IDLE };
      return {
        getState: () => state,
        load: (item) => { state = { item: { id: item.id, title: item.title ?? '' }, status: 'ready', upNextItem: null, positionSec: 0 }; return state; },
        play: () => ({ ...state, status: 'playing' }),
        pause: () => ({ ...state, status: 'paused' }),
        seek: (pos) => ({ ...state, positionSec: pos }),
        skipActiveSegment: () => state,
        stop: () => IDLE,
        startAdBreak: () => state,
        endAdBreak: () => state,
        setAudioTrack: () => state,
        setSubtitleTrack: () => state,
        setPlaybackRate: () => state,
        setSubtitleStyle: () => state,
        sendHeartbeat: () => state,
        complete: () => state,
      };
    };

    const pb = createLazyPlaybackController<LazyPlaybackEngineLike<TestState>, TestState>({
      idleState: IDLE,
      createEngine: async () => mkEngine(),
    });
    pb.proxy.play();
    pb.proxy.pause();
    pb.proxy.seek(1);
    pb.proxy.skipActiveSegment();
    pb.proxy.setAudioTrack('en');
    pb.proxy.setSubtitleTrack('off');
    pb.proxy.setPlaybackRate(1);
    pb.proxy.sendHeartbeat();
    pb.proxy.complete();
    pb.proxy.stop();
    await pb.ensurePlaybackEngine();
    pb.proxy.load({ id: 'm-1' });
    pb.proxy.play();
    pb.proxy.pause();
    pb.proxy.seek(10);
    pb.proxy.skipActiveSegment();
    pb.proxy.setAudioTrack('en');
    pb.proxy.setSubtitleTrack('off');
    pb.proxy.setPlaybackRate(1.5);
    pb.proxy.sendHeartbeat();
    pb.proxy.complete();
    pb.proxy.stop();
    await pb.resetForTarget();

    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    selectStoreSnapshot(store);
    selectWatchlist(store);
    selectSettings(store);
    selectNotifications(store);
    selectPlayerState(pb.proxy);
    selectPlayerStatus(pb.proxy);

    const ops = createAppOpsSignalsClient({ app: 'contract', targetId: 'desktop-web', endpointUrl: null });
    assert.equal(ops.recordRoute('/'), true);

    const handleKey = createShellKeyHandler({
      getInputManager: () => ({ handleKeyEvent: () => null }),
      spatialNav: { move: () => {} },
      router: { getCurrent: () => ({ path: '/' }), navigate: () => {} },
      devTools: { toggle: () => {}, isOpen: () => false, close: () => {} },
    });
    assert.equal(typeof handleKey, 'function');

    const compReg = createStandardComponentRegistry({
      loaders: { shell: async () => [], discovery: async () => [], player: async () => [], account: async () => [], live: async () => [], books: async () => [], music: async () => [], admin: async () => [] },
      tagGroupMap: { 'sbc-hero': 'discovery' },
    });
    await compReg.ensureComponentsForView('home');

    const listeners = new Map<string, Set<EventListener>>();
    const target: EventTarget = {
      addEventListener: (t, fn) => { if (!listeners.has(t)) listeners.set(t, new Set()); if (typeof fn === 'function') listeners.get(t)?.add(fn); },
      removeEventListener: (t, fn) => { if (typeof fn === 'function') listeners.get(t)?.delete(fn); },
      dispatchEvent: (ev) => { for (const fn of listeners.get(ev.type) ?? []) fn(ev); return true; },
    };
    const binder = createStandardShellEventBinder({
      rootContainer: target,
      windowTarget: target,
      router: { navigate: () => {}, getCurrent: () => ({ path: '/' }) },
      onUtilityAction: () => {},
    });
    target.dispatchEvent(new CustomEvent('sbc-navigate', { detail: { path: '/' } }));
    target.dispatchEvent(new CustomEvent('sbc-utility-action', { detail: { action: 'toggle-theme' } }));
    binder.unbind();

    const coreIds = Object.values(APP_VIEW_ID).filter((id): id is CoreAppViewId => CORE_APP_ROUTES.some((r) => r.view === id));
    const coreMap: Record<string, LazyViewLoader> = Object.fromEntries(coreIds.map((id) => [id, async () => () => {}]));
    const coreHolder: object = { coreMap };
    const extHolder: object = { m: {} };
    const router = createClientRouter({
      eventBus,
      routes: [{ path: '/', view: 'home' }],
      runtimeGlobal: { location: { protocol: 'https:', pathname: '/', search: '' } },
    });

    const navEl = {
      layout: 'rail' as const,
      collapsible: false,
      items: [],
      activePath: '/',
      utilityState: null,
      profile: null,
      menuOpen: false,
      closeMenu: () => {},
    };
    const shell = mountOpenClientShell({
      navEl,
      viewRegistry: createTieredViewRegistry({ core: Reflect.get(coreHolder, 'coreMap'), loadExtended: async () => Reflect.get(extHolder, 'm') }),
    });
    await shell.renderRoute({ view: 'home', route: '/', ctx: {} });
    assert.equal(navEl.activePath, '/');
    shell.unmount();

    const app = createOpenClientApp({
      router,
      viewRegistry: createTieredViewRegistry({ core: Reflect.get(coreHolder, 'coreMap'), loadExtended: async () => Reflect.get(extHolder, 'm') }),
      createViewContext: () => ({}),
    });
    await app.start();
    app.dispose();
  });
});
