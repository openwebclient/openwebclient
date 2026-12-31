import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createLgSystemUiBridge } from '#device-profiles/oemHooks/lgSystemUiBridge';

describe('createLgSystemUiBridge', () => {
  it('bridges LG Magic Remote cursorStateChange and keyboardStateChange events', () => {
    const bus = createEventBus();
    const events: Array<unknown[]> = [];
    const readProp = (value: unknown, key: string): unknown =>
      value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
    bus.on('platform:lg-system-ui', (p) =>
      events.push(['lg', readProp(p, 'pointerActive'), readProp(p, 'keyboardOpen')]),
    );

    const docListeners = new Map<string, (ev: { detail?: Record<string, unknown> }) => void>();
    const lg = createLgSystemUiBridge({
      eventBus: bus,
      documentTarget: {
        addEventListener(type, fn) { docListeners.set(type, fn); },
        removeEventListener(type) { docListeners.delete(type); },
      },
    });

    const stopLg = lg.start();
    docListeners.get('cursorStateChange')?.({ detail: { visibility: true } });
    docListeners.get('keyboardStateChange')?.({ detail: { visibility: true } });
    assert.equal(lg.getState().helperArrowsVisible, true);
    assert.equal(lg.getState().keyboardOpen, true);
    stopLg();
    assert.equal(docListeners.size, 0);

    assert.deepEqual(events, [
      ['lg', true, false],
      ['lg', true, true],
    ]);

    lg.setHelperArrowsVisible(false);
    assert.equal(lg.getState().helperArrowsVisible, false);

    lg.start();
    docListeners.get('cursorStateChange')?.({ detail: { visibility: false } });
    assert.equal(lg.getState().pointerActive, false);
    lg.stop();
    lg.stop(); // idempotent

    const noopLg = createLgSystemUiBridge({ documentTarget: null });
    const stopNoop = noopLg.start();
    stopNoop();
  });
});
