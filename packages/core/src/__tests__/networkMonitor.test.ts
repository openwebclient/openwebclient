import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createNetworkMonitor } from '#core/networkMonitor';

describe('createNetworkMonitor', () => {
  it('should track online/offline transitions, deduplicate redundant updates, and detach listeners on destroy', () => {
    const bus = createEventBus();
    const emitted: Array<{ type: string; online: unknown }> = [];
    bus.on('network:offline', (d) => emitted.push({ type: 'offline', online: Reflect.get(Object(d), 'online') }));
    bus.on('network:online', (d) => emitted.push({ type: 'online', online: Reflect.get(Object(d), 'online') }));

    const listeners = new Map<string, () => void>();
    const monitor = createNetworkMonitor({
      eventBus: bus,
      navigatorRef: { onLine: true },
      windowRef: {
        addEventListener: (t, fn) => listeners.set(t, fn),
        removeEventListener: (t) => listeners.delete(t),
      },
    });

    assert.equal(monitor.isOnline(), true);
    assert.equal(monitor.setOnline(true), true);
    assert.equal(emitted.length, 0);

    listeners.get('offline')?.();
    assert.equal(monitor.isOnline(), false);
    listeners.get('online')?.();
    assert.equal(monitor.isOnline(), true);
    assert.deepEqual(emitted, [
      { type: 'offline', online: false },
      { type: 'online', online: true },
    ]);

    monitor.destroy();
    assert.equal(listeners.size, 0);
  });
});
