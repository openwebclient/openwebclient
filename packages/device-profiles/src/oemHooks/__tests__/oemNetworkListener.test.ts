import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createOemNetworkListener } from '#device-profiles/oemHooks/oemNetworkListener';

describe('createOemNetworkListener', () => {
  it('bridges browser online/offline events and Samsung WebAPI network codes cleanly', () => {
    const bus = createEventBus();
    const events: Array<unknown[]> = [];
    const readProp = (value: unknown, key: string): unknown =>
      value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
    bus.on('network:offline', (p) => events.push(['offline', readProp(p, 'source')]));
    bus.on('network:online', (p) => events.push(['online', readProp(p, 'source')]));

    const changes: boolean[] = [];
    const winListeners = new Map<string, () => void>();
    const browserNet = createOemNetworkListener({
      eventBus: bus,
      onChange: (v) => changes.push(v),
      runtimeGlobal: {
        navigator: { onLine: true },
        addEventListener: (t, fn) => winListeners.set(t, fn),
        removeEventListener: (t) => winListeners.delete(t),
      },
    });
    assert.equal(browserNet.source, 'browser-navigator');
    const stopBrowser = browserNet.start();
    winListeners.get('offline')?.();
    winListeners.get('offline')?.();
    winListeners.get('online')?.();
    assert.deepEqual(changes, [false, true]);
    stopBrowser();
    assert.equal(winListeners.size, 0);

    let invokeSamsung: (state: number) => void = () => {
      assert.fail('Samsung network listener was not registered');
    };
    let removedId: number | null = null;
    const samsungNet = createOemNetworkListener({
      eventBus: bus,
      samsungNetworkApi: {
        isConnectedToGateway: () => true,
        addNetworkStateChangeListener(cb) {
          invokeSamsung = cb;
          return 77;
        },
        removeNetworkStateChangeListener(id) {
          removedId = id;
        },
      },
    });
    const stopNet = samsungNet.start();
    assert.equal(samsungNet.source, 'samsung-webapis');
    assert.equal(samsungNet.isOnline(), true);
    invokeSamsung(5);
    assert.equal(samsungNet.isOnline(), false);
    invokeSamsung(4);
    assert.equal(samsungNet.isOnline(), true);
    stopNet();
    assert.equal(removedId, 77);

    assert.deepEqual(events, [
      ['offline', 'browser-navigator'],
      ['online', 'browser-navigator'],
      ['offline', 'samsung-webapis'],
      ['online', 'samsung-webapis'],
    ]);
  });
});
