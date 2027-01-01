import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core';
import { createPlatformRuntime } from '../createPlatformRuntime.ts';

describe('app-kit/app/createPlatformRuntime', () => {
  it('owns deviceContext, inputManager, switchDeviceTarget, and dispose without DOM access', () => {
    const eventBus = createEventBus();
    const runtime = createPlatformRuntime({ eventBus, initialTargetId: 'desktop-web' });

    assert.equal(runtime.getDeviceContext().targetId, 'desktop-web');
    const initialInput = runtime.getInputManager();
    assert.ok(initialInput);

    const switched = runtime.switchDeviceTarget('tv-web');
    assert.equal(switched.targetId, 'tv-web');
    assert.equal(runtime.getDeviceContext().targetId, 'tv-web');
    assert.notEqual(runtime.getInputManager(), initialInput);

    runtime.dispose();
    runtime.dispose();
  });

  it('binds and cleans up modality DOM listeners when targetDocument is provided', () => {
    const eventBus = createEventBus();
    const listeners = new Map<string, number>();
    const targetDoc: EventTarget = {
      addEventListener: (type: string) => { listeners.set(type, (listeners.get(type) ?? 0) + 1); },
      removeEventListener: (type: string) => { listeners.set(type, Math.max(0, (listeners.get(type) ?? 0) - 1)); },
      dispatchEvent: () => true,
    };

    const runtime = createPlatformRuntime({
      eventBus,
      initialTargetId: 'desktop-web',
      targetDocument: targetDoc,
    });
    assert.ok(listeners.size > 0);

    runtime.switchDeviceTarget('mobile-web');
    assert.ok(listeners.size > 0);

    runtime.dispose();
    for (const count of listeners.values()) {
      assert.equal(count, 0);
    }
  });

  it('supports deferred attachModalityDom() after DOM-free creation and re-binds on switchDeviceTarget()', () => {
    const eventBus = createEventBus();
    const listenersA = new Map<string, number>();
    const docA: EventTarget = {
      addEventListener: (type: string) => { listenersA.set(type, (listenersA.get(type) ?? 0) + 1); },
      removeEventListener: (type: string) => { listenersA.set(type, Math.max(0, (listenersA.get(type) ?? 0) - 1)); },
      dispatchEvent: () => true,
    };
    const listenersB = new Map<string, number>();
    const docB: EventTarget = {
      addEventListener: (type: string) => { listenersB.set(type, (listenersB.get(type) ?? 0) + 1); },
      removeEventListener: (type: string) => { listenersB.set(type, Math.max(0, (listenersB.get(type) ?? 0) - 1)); },
      dispatchEvent: () => true,
    };

    const runtime = createPlatformRuntime({ eventBus, initialTargetId: 'desktop-web' });
    assert.equal(listenersA.size, 0);

    runtime.attachModalityDom(docA);
    assert.ok(listenersA.size > 0);

    runtime.switchDeviceTarget('tv-web');
    for (const count of listenersA.values()) {
      assert.equal(count, 1);
    }

    runtime.attachModalityDom(docB);
    for (const count of listenersA.values()) {
      assert.equal(count, 0);
    }
    assert.ok(listenersB.size > 0);

    runtime.attachModalityDom(null);
    for (const count of listenersB.values()) {
      assert.equal(count, 0);
    }

    runtime.dispose();
  });
});
