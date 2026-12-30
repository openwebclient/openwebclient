import type { EventBus, EventBusHandler, EventBusHistoryEntry, Unsubscribe } from './types.ts';

/** Configuration for `createEventBus`, including bounded diagnostic history retention. */
export interface CreateEventBusOptions {
  maxHistory?: number;
}

function dispatchBusEvent(
  target: EventTarget,
  record: (type: string, detail: unknown) => void,
  type: string,
): Record<string, unknown>;
function dispatchBusEvent<T>(
  target: EventTarget,
  record: (type: string, detail: unknown) => void,
  type: string,
  detail: T,
): T;
function dispatchBusEvent(
  target: EventTarget,
  record: (type: string, detail: unknown) => void,
  type: string,
  detail: unknown = {},
): unknown {
  if (!type || typeof type !== 'string') {
    throw new Error('Event type must be a non-empty string.');
  }
  record(type, detail);
  target.dispatchEvent(new CustomEvent(type, { detail }));
  if (type !== '*') {
    target.dispatchEvent(new CustomEvent('*', { detail: { type, detail } }));
  }
  return detail;
}

/**
 * Plain-TS event bus built on standard EventTarget / CustomEvent semantics.
 * Supports namespaced events, once listeners, wildcard subscriptions ('*'),
 * and bounded diagnostic history for DevTools / telemetry inspection.
 */
export const createEventBus = ({ maxHistory = 100 }: CreateEventBusOptions = {}): EventBus => {
  const target = new EventTarget();
  const history: EventBusHistoryEntry[] = [];

  const record = (type: string, detail: unknown): void => {
    history.push({ type, detail, timestamp: Date.now() });
    if (history.length > maxHistory) {
      history.shift();
    }
  };

  const emit: EventBus['emit'] = <T>(type: string, ...args: [] | [T]) =>
    args.length === 0 ? dispatchBusEvent(target, record, type) : dispatchBusEvent(target, record, type, args[0]);

  const on = <T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe => {
    const wrapped = (event: Event): void => {
      if (!(event instanceof CustomEvent)) return;
      handler(event.detail, event);
    };
    target.addEventListener(type, wrapped);
    return () => target.removeEventListener(type, wrapped);
  };

  const once = <T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe => {
    let unsubscribe: Unsubscribe = () => {};
    unsubscribe = on<T>(type, (detail, event) => {
      unsubscribe();
      handler(detail, event);
    });
    return unsubscribe;
  };

  const getHistory = (): EventBusHistoryEntry[] => {
    return history.slice();
  };

  const clearHistory = (): void => {
    history.length = 0;
  };

  return Object.freeze({
    emit,
    on,
    once,
    getHistory,
    clearHistory,
  });
};
