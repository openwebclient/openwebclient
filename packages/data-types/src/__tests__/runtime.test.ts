import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type {
  EventBus,
  FeatureFlags,
  PersistedStorage,
  PluginRegistry,
  ReactiveStore,
  StructuredLogger,
} from '../runtime.ts';

describe('data-types/runtime', () => {
  it('models EventBus, ReactiveStore, FeatureFlags, PersistedStorage, and StructuredLogger structurally', () => {
    const bus: EventBus = {
      emit: () => ({}),
      on: () => () => {},
      once: () => () => {},
      getHistory: () => [],
      clearHistory: () => {},
    };
    const store: ReactiveStore<{ count: number }> = {
      getState: () => ({ count: 1 }),
      dispatch: () => ({ count: 2 }),
      select: () => () => {},
      subscribe: () => () => {},
    };
    const flags: FeatureFlags = {
      isEnabled: (_k, fallback = false) => fallback,
      getValue: (_k, fallback) => fallback,
      setOverride: () => {},
      getAll: () => ({}),
    };
    const storage: PersistedStorage = {
      get: (_k, fallback) => fallback,
      set: () => true,
      remove: () => {},
      hydrateSlice: (_k, defaults) => defaults,
    };
    const plugins: PluginRegistry = {
      register: () => () => {},
      unregister: () => true,
      destroy: () => true,
      destroyAll: () => {},
      list: () => [],
      has: () => false,
    };
    const logger: StructuredLogger = {
      debug: () => {},
      info: () => {},
      warn: () => {},
      error: () => {},
      child: () => logger,
      getHistory: () => [],
    };

    assert.equal(store.getState().count, 1);
    assert.equal(flags.isEnabled('test', true), true);
    assert.equal(storage.get('k', 'v'), 'v');
    assert.deepEqual(bus.getHistory(), []);
    assert.deepEqual(plugins.list(), []);
    assert.deepEqual(logger.getHistory(), []);
  });
});
