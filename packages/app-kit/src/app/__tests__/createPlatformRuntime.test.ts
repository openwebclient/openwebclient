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
});
