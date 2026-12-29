import type { ComputedSignal, Signal, SignalListener, Unsubscribe } from '../types.ts';

const isUpdater = <T>(nextValue: T | ((prev: T) => T)): nextValue is (prev: T) => T => {
  return typeof nextValue === 'function';
};

export const createSignal = <T>(initialValue: T): Signal<T> => {
  let value = initialValue;
  const listeners = new Set<SignalListener<T>>();

  const get = (): T => {
    return value;
  };

  const set = (nextValue: T | ((prev: T) => T)): T => {
    const resolved = isUpdater(nextValue) ? nextValue(value) : nextValue;
    if (Object.is(resolved, value)) return value;
    const prev = value;
    value = resolved;
    for (const listener of listeners) {
      listener(value, prev);
    }
    return value;
  };

  const subscribe = (
    listener: SignalListener<T>,
    { immediate = false }: { immediate?: boolean } = {},
  ): Unsubscribe => {
    listeners.add(listener);
    if (immediate) listener(value, undefined);
    return () => listeners.delete(listener);
  };

  return Object.freeze({ get, set, subscribe });
};

export const createComputed = <T>(
  sources: ReadonlyArray<Signal<unknown>>,
  computeFn: (...values: unknown[]) => T,
): ComputedSignal<T> => {
  const output = createSignal<T>(computeFn(...sources.map((s) => s.get())));
  const unsubs = sources.map((source) =>
    source.subscribe(() => {
      output.set(computeFn(...sources.map((s) => s.get())));
    }),
  );

  return Object.freeze({
    get: output.get,
    subscribe: output.subscribe,
    dispose() {
      for (const unsub of unsubs) unsub();
    },
  });
};
