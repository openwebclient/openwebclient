import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { TheaterController } from '../index.ts';
import { asDomDouble, MockElement, type MockEvent } from '#test-harness';

function createHostTarget(): { host: EventTarget; events: Array<{ type: string; detail: Record<string, unknown> }> } {
  const host = new EventTarget();
  const events: Array<{ type: string; detail: Record<string, unknown> }> = [];
  host.addEventListener('sbc-player-action', (ev: Event) => {
    const detail: unknown = Reflect.get(ev, 'detail');
    events.push({
      type: ev.type,
      detail: typeof detail === 'object' && detail !== null ? Object.fromEntries(Object.entries(detail)) : {},
    });
  });
  return { host, events };
}

describe('TheaterController', () => {
  it('syncs initial attributes, toggles theater state, and emits sbc-player-action', () => {
    const { host, events } = createHostTarget();
    const stage = new MockElement('div', { 'data-fullscreen': 'false' });
    const btn = new MockElement('button', { id: 'btn-theater' });
    const observed: boolean[] = [];

    const controller = new TheaterController({
      host,
      stage,
      button: asDomDouble(btn),
      onChange: (enabled) => observed.push(enabled),
    });

    assert.equal(controller.isTheater(), false);
    assert.equal(stage.getAttribute('data-theater'), 'false');
    assert.equal(btn.getAttribute('aria-pressed'), 'false');
    assert.equal(events.length, 0);

    assert.equal(controller.toggle(), true);
    assert.equal(controller.isTheater(), true);
    assert.equal(stage.getAttribute('data-theater'), 'true');
    assert.equal(btn.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(observed, [true]);
    assert.equal(events.length, 1);
    assert.deepEqual(events[0]?.detail, { command: PLAYER_COMMAND.TOGGLE_THEATER, theater: true });

    // Idempotent setTheater(true) does not emit duplicate action events.
    assert.equal(controller.setTheater(true), true);
    assert.equal(events.length, 1);

    // Button click toggles theater off.
    btn.click();
    assert.equal(controller.isTheater(), false);
    assert.equal(stage.getAttribute('data-theater'), 'false');
    assert.equal(btn.getAttribute('aria-pressed'), 'false');
    assert.deepEqual(observed, [true, false]);
    assert.deepEqual(events[1]?.detail, { command: PLAYER_COMMAND.TOGGLE_THEATER, theater: false });

    controller.destroy();
  });

  it('keeps theater state distinct from native fullscreen and invokes onExitFullscreen when entering from fullscreen', () => {
    const { host, events } = createHostTarget();
    const stage = new MockElement('div', { 'data-fullscreen': 'true' });
    const btn = new MockElement('button', { id: 'btn-theater' });
    let fullscreen = true;
    let exitFsCalls = 0;

    const controller = new TheaterController({
      host,
      stage,
      button: asDomDouble(btn),
      isFullscreen: () => fullscreen,
      onExitFullscreen: () => {
        exitFsCalls += 1;
        fullscreen = false;
        stage.setAttribute('data-fullscreen', 'false');
      },
    });

    assert.equal(controller.isFullscreen(), true);
    assert.equal(controller.isTheater(), false);
    assert.equal(stage.getAttribute('data-theater'), 'false');
    assert.equal(stage.getAttribute('data-fullscreen'), 'true');

    assert.equal(controller.setTheater(true), true);
    assert.equal(exitFsCalls, 1);
    assert.equal(controller.isTheater(), true);
    assert.equal(stage.getAttribute('data-theater'), 'true');
    assert.equal(stage.getAttribute('data-fullscreen'), 'false');
    assert.equal(events.length, 1);

    // Exiting theater never forces native fullscreen state changes.
    assert.equal(controller.setTheater(false), false);
    assert.equal(stage.getAttribute('data-fullscreen'), 'false');
    assert.equal(controller.isTheater(), false);
    controller.destroy();
  });

  it('supports initialTheater and removes listeners cleanly on destroy()', () => {
    const { host, events } = createHostTarget();
    const stage = new MockElement('div');
    const btn = new MockElement('button', { id: 'btn-theater' });
    const controller = new TheaterController({
      host,
      stage,
      button: asDomDouble(btn),
      initialTheater: true,
    });

    assert.equal(controller.isTheater(), true);
    assert.equal(stage.getAttribute('data-theater'), 'true');
    assert.equal(btn.getAttribute('aria-pressed'), 'true');
    assert.equal(btn.listeners.get('click')?.length, 1);

    controller.destroy();
    assert.equal(btn.listeners.get('click')?.length ?? 0, 0);

    // Click and imperative calls after destroy are no-ops.
    const ev: MockEvent = { type: 'click' };
    btn.dispatchEvent(ev);
    assert.equal(controller.toggle(), true);
    assert.equal(controller.setTheater(false), true);
    assert.equal(events.length, 0);
  });
});
