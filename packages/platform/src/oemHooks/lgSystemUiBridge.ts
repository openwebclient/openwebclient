import type { EventBus } from '@openwebclient/data-types/runtime';

/** Live Magic Remote pointer, rail helper-arrow, and on-screen keyboard visibility state. */
export interface LgSystemUiState {
  pointerActive: boolean;
  helperArrowsVisible: boolean;
  keyboardOpen: boolean;
}

/** Lifecycle handle for subscribing to LG webOS pointer and system-keyboard events. */
export interface LgSystemUiBridge {
  getState(): LgSystemUiState;
  start(): () => void;
  stop(): void;
  setHelperArrowsVisible(visible: boolean): void;
}

interface LgDocumentTargetLike {
  addEventListener?(type: string, fn: (ev: { detail?: Record<string, unknown> }) => void): void;
  removeEventListener?(type: string, fn: (ev: { detail?: Record<string, unknown> }) => void): void;
}

const createNativeLgDocumentTarget = (nativeDoc: Document): LgDocumentTargetLike => {
  const wrappers = new WeakMap<(ev: { detail?: Record<string, unknown> }) => void, EventListener>();
  return {
    addEventListener(type, fn) {
      const wrapped: EventListener = (ev) => {
        const rawDetail = 'detail' in ev ? Reflect.get(ev, 'detail') : undefined;
        const detail = rawDetail && typeof rawDetail === 'object' ? Object.fromEntries(Object.entries(rawDetail)) : undefined;
        fn(detail ? { detail } : {});
      };
      wrappers.set(fn, wrapped);
      nativeDoc.addEventListener(type, wrapped);
    },
    removeEventListener(type, fn) {
      const wrapped = wrappers.get(fn);
      if (wrapped) nativeDoc.removeEventListener(type, wrapped);
    },
  };
};

/**
 * LG webOS Magic Remote pointer & System UI (`cursorStateChange` + `keyboardStateChange`)
 * bridge with automatic helper-arrow visibility control for leanback rails.
 */
export const createLgSystemUiBridge = (options: {
  eventBus?: EventBus | null;
  documentTarget?: LgDocumentTargetLike | null;
} = {}): LgSystemUiBridge => {
  const { eventBus = null, documentTarget } = options;
  const doc =
    documentTarget !== undefined
      ? documentTarget
      : typeof document !== 'undefined'
        ? createNativeLgDocumentTarget(document)
        : null;

  let state: LgSystemUiState = {
    pointerActive: false,
    helperArrowsVisible: false,
    keyboardOpen: false,
  };
  let cleanup: (() => void) | null = null;

  const update = (patch: Partial<LgSystemUiState>): void => {
    state = { ...state, ...patch };
    eventBus?.emit('platform:lg-system-ui', { ...state });
  };

  const stop = (): void => {
    if (cleanup) {
      cleanup();
      cleanup = null;
    }
  };

  const start = (): () => void => {
    stop();

    const onCursor = (ev: { detail?: Record<string, unknown> }): void => {
      const visible = Boolean(ev?.detail?.['visibility']);
      update({ pointerActive: visible, helperArrowsVisible: visible });
    };
    const onKeyboard = (ev: { detail?: Record<string, unknown> }): void => {
      update({ keyboardOpen: Boolean(ev?.detail?.['visibility']) });
    };

    doc?.addEventListener?.('cursorStateChange', onCursor);
    doc?.addEventListener?.('keyboardStateChange', onKeyboard);
    cleanup = () => {
      doc?.removeEventListener?.('cursorStateChange', onCursor);
      doc?.removeEventListener?.('keyboardStateChange', onKeyboard);
    };

    return stop;
  };

  return Object.freeze({
    getState: () => ({ ...state }),
    start,
    stop,
    setHelperArrowsVisible(visible: boolean) {
      update({ helperArrowsVisible: Boolean(visible) });
    },
  });
};
