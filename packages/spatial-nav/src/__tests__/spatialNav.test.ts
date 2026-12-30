import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  collectFocusableElements,
  createInputManager,
  createSpatialDomNavigator,
  INPUT_ACTIONS,
  type SpatialElementLike,
} from '../index.ts';

const createMockElement = (
  id: string,
  rect: { left: number; top: number; width: number; height: number },
  opts: { focusable?: boolean; shadowChildren?: SpatialElementLike[]; hidden?: boolean } = {},
): SpatialElementLike => {
  const focusable = opts.focusable ?? true;
  return {
    hidden: opts.hidden ?? false,
    isConnected: true,
    children: [],
    matches: (sel: string) => focusable && sel.includes('button'),
    getBoundingClientRect: () => rect,
    focus: () => {},
    querySelectorAll: () => [],
    shadowRoot: opts.shadowChildren
      ? {
          children: opts.shadowChildren,
          querySelectorAll: () => opts.shadowChildren ?? [],
        }
      : null,
    getAttribute: (name: string) => (name === 'id' ? id : null),
  };
};

describe('@openwebclient/spatial-nav', () => {
  it('traverses open Shadow DOM boundaries and skips hidden subtrees', () => {
    const shadowBtn = createMockElement('shadow-btn', { left: 220, top: 100, width: 100, height: 40 });
    const hostCard = createMockElement(
      'host-card',
      { left: 200, top: 80, width: 140, height: 80 },
      { focusable: false, shadowChildren: [shadowBtn] },
    );
    const hiddenBtn = createMockElement('hidden-btn', { left: 400, top: 100, width: 100, height: 40 }, { hidden: true });
    const rootBtn = createMockElement('root-btn', { left: 20, top: 100, width: 100, height: 40 });

    const root = {
      children: [rootBtn, hostCard, hiddenBtn],
      querySelectorAll: () => [rootBtn, hostCard, hiddenBtn],
    };

    const collected = collectFocusableElements(root);
    assert.deepEqual(collected, [rootBtn, shadowBtn]);

    const nav = createSpatialDomNavigator({ rootContainer: root });
    nav.focusElement(rootBtn);
    const moved = nav.move('right');
    assert.equal(moved, shadowBtn);
  });

  it('supports multi-zone focus restoration and gamepad-to-LRUD axis/button edges', () => {
    const manager = createInputManager({ initialMode: 'spatial' });
    manager.registerFocusable('rail-a-1', { x: 100, y: 100, group: 'rail-a' });
    manager.registerFocusable('rail-a-2', { x: 300, y: 100, group: 'rail-a' });
    manager.registerFocusable('rail-b-1', { x: 100, y: 300, group: 'rail-b' });

    manager.setFocus('rail-a-2');
    manager.saveFocusState('home');

    manager.setFocus('rail-b-1');
    assert.equal(manager.getFocusedId(), 'rail-b-1');

    // Poll gamepad analog stick right -> switches to gamepad mode and moves LRUD
    const polled = manager.pollGamepads(
      [{ index: 0, connected: true, buttons: [], axes: [0.9, 0] }],
      1000,
    );
    assert.equal(polled[0]?.action, INPUT_ACTIONS.RIGHT);
    assert.equal(manager.getMode(), 'gamepad');

    // Restore focus state for 'home' zone
    const restored = manager.restoreFocusState('home');
    assert.equal(restored?.id, 'rail-a-2');
    assert.equal(manager.getFocusedId(), 'rail-a-2');
  });
});
