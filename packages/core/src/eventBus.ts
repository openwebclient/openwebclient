import type { EventBus, EventBusHandler, EventBusHistoryEntry, Unsubscribe } from './types.ts';

/** Configuration for `createEventBus`, including bounded diagnostic history retention. */
export interface CreateEventBusOptions {
  maxHistory?: number;
}

function send(target: EventTarget, history: EventBusHistoryEntry[], maxHistory: number, type: string): Record<string, unknown>;
function send<T>(target: EventTarget, history: EventBusHistoryEntry[], maxHistory: number, type: string, detail: T): T;
function send(
  target: EventTarget,
  history: EventBusHistoryEntry[],
  maxHistory: number,
  type: string,
  detail: unknown = {},
): unknown {
  if (!type || typeof type !== 'string') throw new Error('Event type must be a non-empty string.');

  history.push({ type, detail, timestamp: Date.now() });
  if (history.length > maxHistory) history.shift();

  target.dispatchEvent(new CustomEvent(type, { detail }));
  if (type !== '*') target.dispatchEvent(new CustomEvent('*', { detail: { type, detail } }));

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

  const emit: EventBus['emit'] = <T>(type: string, ...args: [] | [T]) =>
    args.length === 0 ? send(target, history, maxHistory, type) : send(target, history, maxHistory, type, args[0]);

  const on = <T = unknown>(type: string, handler: EventBusHandler<T>, onceOnly = false): Unsubscribe => {
    const wrapped = (event: Event): void => {
      if (event instanceof CustomEvent) handler(event.detail, event);
    };
    target.addEventListener(type, wrapped, onceOnly ? { once: true } : undefined);
    return () => target.removeEventListener(type, wrapped);
  };

  const once = <T = unknown>(type: string, handler: EventBusHandler<T>): Unsubscribe => on(type, handler, true);

  return Object.freeze({
    emit,
    on,
    once,
    getHistory: () => history.slice(),
    clearHistory: () => { history.length = 0; },
  });
};
