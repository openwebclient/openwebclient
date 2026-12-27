import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { INPUT_ACTIONS } from '#src/input/constants';
import { createInputManager } from '#src/input/createInputManager';

describe('createInputManager', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sut: ReturnType<typeof createInputManager>;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createInputManager({
      eventBus,
      deviceContext: { clientClass: 'smart-tv' },
    });
  });

  it('maps TV remote keycodes and respects Backspace inside text inputs', () => {
    const actions: unknown[] = [];
    eventBus.on('input:action', (ev) => {
      if (ev && typeof ev === 'object' && 'action' in ev) {
        actions.push(ev.action);
      }
    });

    assert.equal(sut.handleKeyEvent({ keyCode: 10009 })?.action, INPUT_ACTIONS.BACK);
    assert.equal(sut.handleKeyEvent({ key: 'Backspace', target: { tagName: 'INPUT' } }), null);
    assert.equal(sut.handleKeyEvent({ key: 'ArrowRight' })?.action, INPUT_ACTIONS.RIGHT);
    assert.deepEqual(actions, [INPUT_ACTIONS.BACK, INPUT_ACTIONS.RIGHT]);
  });

  it('navigates spatial focus registry and restores saved page focus', () => {
    sut.registerFocusable('btn-1', { x: 0, y: 0 });
    sut.registerFocusable('btn-2', { x: 200, y: 0 });

    sut.setFocus('btn-1');
    sut.moveSpatial(INPUT_ACTIONS.RIGHT);
    assert.equal(sut.getFocusedId(), 'btn-2');

    sut.saveFocusState('home');
    sut.setFocus('btn-1');
    sut.restoreFocusState('home');
    assert.equal(sut.getFocusedId(), 'btn-2');
  });

  it('switches input mode on pointer activity and gamepad edge triggers', () => {
    sut.handlePointerActivity();
    assert.equal(sut.getMode(), 'pointer');

    const pressed = Array.from({ length: 16 }, (_, idx) => ({ pressed: idx === 15 }));
    const results = sut.handleGamepadSnapshot({ buttons: pressed, axes: [0, 0] }, []);
    assert.equal(sut.getMode(), 'gamepad');
    assert.equal(results[0]?.action, INPUT_ACTIONS.RIGHT);
  });

  it('isolates multiple gamepads per index and throttles held analog axis repeats', () => {
    const manager = createInputManager({
      eventBus,
      gamepad: { deadzone: 0.65, repeatDelayMs: 350, repeatIntervalMs: 150 },
    });
    manager.registerFocusable('n1', { x: 0, y: 0 });
    manager.registerFocusable('n2', { x: 100, y: 0 });
    manager.registerFocusable('n3', { x: 200, y: 0 });
    manager.setFocus('n1');

    const pad0Right = { index: 0, connected: true, buttons: [], axes: [0.9, 0] };
    const pad1Drift = { index: 1, connected: true, buttons: [], axes: [-0.25, 0.3] };

    assert.deepEqual(
      manager.pollGamepads([pad0Right, pad1Drift], 1000).map((r) => r?.action),
      [INPUT_ACTIONS.RIGHT],
    );
    assert.equal(manager.getFocusedId(), 'n2');

    assert.equal(manager.pollGamepads([pad0Right, pad1Drift], 1200).length, 0);

    assert.deepEqual(
      manager.pollGamepads([pad0Right, pad1Drift], 1350).map((r) => r?.action),
      [INPUT_ACTIONS.RIGHT],
    );
    assert.equal(manager.getFocusedId(), 'n3');

    const pad1Select = {
      index: 1,
      connected: true,
      buttons: [{ pressed: true }],
      axes: [0, 0],
    };
    assert.deepEqual(
      manager.pollGamepads([pad0Right, pad1Select], 1450).map((r) => r?.action),
      [INPUT_ACTIONS.SELECT],
    );

    assert.deepEqual(
      manager.pollGamepads([pad0Right, pad1Select], 1500).map((r) => r?.action),
      [INPUT_ACTIONS.RIGHT],
    );

    assert.equal(manager.pollGamepads([{ index: 0, connected: true, buttons: [], axes: [0, 0] }], 1520).length, 0);
    assert.deepEqual(
      manager.pollGamepads([pad0Right], 1530).map((r) => r?.action),
      [INPUT_ACTIONS.RIGHT],
    );
  });
});
