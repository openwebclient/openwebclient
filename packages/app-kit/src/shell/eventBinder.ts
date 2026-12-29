/** Leak-free CustomEvent listener binder with optional post-handler re-rendering. */
export interface SharedEventBinder {
  on<T = Record<string, unknown>>(
    eventName: string,
    handler: (detail: T) => void | Promise<void>,
    render?: boolean,
  ): void;
  unbind(): void;
}

const isPromiseLike = (value: unknown): value is Promise<void> =>
  typeof value === 'object' && value !== null && 'then' in value && typeof value.then === 'function';

/** Posts an offline media cache control message to the active service worker when available. */
export const postServiceWorkerMessage = (type: string, url?: string | null): void => {
  if (url && typeof navigator !== 'undefined') {
    navigator.serviceWorker?.controller?.postMessage?.({ type, url });
  }
};

/** Creates a leak-free CustomEvent listener binder with optional post-handler re-rendering. */
export const createEventBinder = (
  rootContainer: EventTarget,
  renderView?: () => void,
): SharedEventBinder => {
  const listeners: Array<[string, EventListener]> = [];

  return {
    on<T = Record<string, unknown>>(
      eventName: string,
      handler: (detail: T) => void | Promise<void>,
      render = false,
    ): void {
      const wrapped: EventListener = (ev) => {
        const detail: T = Reflect.get(ev, 'detail');
        const res = handler(detail);
        if (!render || !renderView) return;
        if (isPromiseLike(res)) void res.then(renderView);
        else renderView();
      };
      rootContainer.addEventListener(eventName, wrapped);
      listeners.push([eventName, wrapped]);
    },
    unbind(): void {
      for (const [ev, fn] of listeners) {
        rootContainer.removeEventListener(ev, fn);
      }
    },
  };
};
