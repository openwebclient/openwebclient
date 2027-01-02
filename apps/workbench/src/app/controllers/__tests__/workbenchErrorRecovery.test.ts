import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createClientRouter, createEventBus } from '@openwebclient/core';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { bindErrorRecoveryEvent } from '../workbenchErrorRecovery.ts';

describe('workbench/controllers/workbenchErrorRecovery', () => {
  it('routes reauth to /settings?tab=servers&reauth=1&next=... and disconnects on home fallback', () => {
    const listeners = new Map<string, Set<EventListener>>();
    const prevDoc = globalThis.document;
    Reflect.set(globalThis, 'document', {
      addEventListener: (type: string, fn: EventListener) => {
        const set = listeners.get(type) ?? new Set<EventListener>();
        set.add(fn);
        listeners.set(type, set);
      },
      removeEventListener: (type: string, fn: EventListener) => {
        listeners.get(type)?.delete(fn);
      },
    });

    try {
      const eventBus = createEventBus();
      const router = createClientRouter({
        eventBus,
        routes: WORKBENCH_ROUTES,
        runtimeGlobal: { location: { protocol: 'https:', pathname: '/details/ep-1', search: '' } },
      });
      let disconnected = 0;
      const dispose = bindErrorRecoveryEvent({ router, onDisconnectSession: () => { disconnected += 1; } });
      router.navigate('/details/ep-1');

      for (const fn of listeners.get('sbc-error-recovery') ?? []) {
        fn(new CustomEvent('sbc-error-recovery', { detail: { action: 'reauth' } }));
      }
      assert.equal(router.getCurrent().path, '/settings');
      assert.deepEqual(router.getCurrent().query, { tab: 'servers', reauth: '1', next: '/details/ep-1' });

      for (const fn of listeners.get('sbc-error-recovery') ?? []) {
        fn(new CustomEvent('sbc-error-recovery', { detail: { action: 'home' } }));
      }
      assert.equal(disconnected, 1);
      assert.equal(router.getCurrent().path, '/');

      dispose();
      assert.equal(listeners.get('sbc-error-recovery')?.size ?? 0, 0);
    } finally {
      Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
