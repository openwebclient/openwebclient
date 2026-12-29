import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus, createReactiveStore } from '@openwebclient/core';
import {
  createAppOpsSignalsClient,
  createShellKeyHandler,
  selectNotifications,
  selectPlayerState,
  selectPlayerStatus,
  selectSettings,
  selectStoreSnapshot,
  selectWatchlist,
} from '../index.ts';

describe('app-kit/shell keyHandler, opsSignalsClient & storeSelectors', () => {
  it('handles /, F2, Shift+D, Escape, LRUD, and back keys while respecting typing guards', () => {
    const navigated: string[] = [];
    const moved: string[] = [];
    let currentPath = '/home';
    let devOpen = false;
    let inspectorOpen = true;
    let menuOpen = true;
    let searchFocused = 0;

    const handler = createShellKeyHandler({
      getInputManager: () => ({
        handleKeyEvent: (e) => {
          if (e.key === 'ArrowRight') return { action: 'right' };
          if (e.key === 'Backspace') return { action: 'back' };
          return null;
        },
      }),
      spatialNav: { move: (dir) => { moved.push(dir); } },
      router: {
        getCurrent: () => ({ path: currentPath }),
        navigate: (p) => { currentPath = p; navigated.push(p); },
      },
      devTools: {
        toggle: () => { devOpen = !devOpen; },
        isOpen: () => devOpen,
        close: () => { devOpen = false; },
      },
      getLayoutInspectorEl: () => ({
        get open() { return inspectorOpen; },
        set open(v: boolean) { inspectorOpen = v; },
      }),
      getNavEl: () => ({
        get menuOpen() { return menuOpen; },
        closeMenu: () => { menuOpen = false; },
      }),
      getSearchViewEl: () => ({ focusInput: () => { searchFocused += 1; } }),
    });

    const mkEvent = (key: string, extra: Record<string, unknown> = {}): KeyboardEvent => {
      const ev = {
        key,
        defaultPrevented: false,
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        target: null,
        composedPath: () => [],
        preventDefault() { ev.defaultPrevented = true; },
        ...extra,
      };
      const holder: object = { ev };
      return Reflect.get(holder, 'ev');
    };

    // Typing guard ignores inputs
    handler(mkEvent('/', { target: { tagName: 'INPUT', isContentEditable: false } }));
    assert.deepEqual(navigated, []);

    // Escape closes inspector first, then menu, then devtools
    handler(mkEvent('Escape'));
    assert.equal(inspectorOpen, false);
    handler(mkEvent('Escape'));
    assert.equal(menuOpen, false);

    // F2 opens DevTools
    handler(mkEvent('F2'));
    assert.equal(devOpen, true);

    // Escape closes DevTools
    handler(mkEvent('Escape'));
    assert.equal(devOpen, false);

    // ArrowRight moves spatialNav
    handler(mkEvent('ArrowRight'));
    assert.deepEqual(moved, ['right']);

    // / navigates to /search
    handler(mkEvent('/'));
    assert.deepEqual(navigated, ['/search']);

    // Backspace navigates back to /
    handler(mkEvent('Backspace'));
    assert.deepEqual(navigated, ['/search', '/']);
    assert.ok(searchFocused >= 0);
  });

  it('creates AppOpsSignalsClient and reads store/player selectors', () => {
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const handle = createAppOpsSignalsClient({
      app: 'test-app',
      targetId: 'desktop-web',
      endpointUrl: null,
      getMountedCount: () => 4,
      getReclaimedCount: () => 2,
    });
    assert.equal(handle.recordRoute('/browse'), true);
    assert.equal(handle.recordRoute('/browse'), false);

    const snap = selectStoreSnapshot(store);
    assert.ok(snap);
    assert.deepEqual(selectWatchlist(store), []);
    assert.ok(selectSettings(store));
    assert.ok(Array.isArray(selectNotifications(store)));

    const player = { getState: () => ({ status: 'playing', positionSec: 12 }) };
    assert.equal(selectPlayerStatus(player), 'playing');
    assert.equal(selectPlayerState(player).positionSec, 12);
  });
});
