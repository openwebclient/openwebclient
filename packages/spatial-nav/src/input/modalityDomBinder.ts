import type { InputEventBusLike, InputManager, InputUnsubscribe } from './types.ts';

/** Minimal DOM document contract required by `bindInputModalityDom` for browser and test environments. */
export interface ModalityDocumentLike {
  documentElement?: { dataset?: Record<string, string | undefined> } | null;
  addEventListener?: (type: string, listener: (ev: Event) => void, options?: AddEventListenerOptions) => void;
  removeEventListener?: (type: string, listener: (ev: Event) => void) => void;
}

/** Options for synchronizing input modality (`pointer` | `spatial` | `gamepad`) onto `documentElement.dataset`. */
export interface BindInputModalityDomOptions {
  targetDocument?: ModalityDocumentLike | null;
  inputManager: Pick<InputManager, 'getMode' | 'handlePointerActivity'>;
  eventBus?: Pick<InputEventBusLike, 'on'> | null;
}

const readPointerCoords = (
  ev: Event,
): { movementX: number; movementY: number; clientX?: number | undefined; clientY?: number | undefined } => {
  const movementX = 'movementX' in ev && typeof ev.movementX === 'number' ? ev.movementX : 0;
  const movementY = 'movementY' in ev && typeof ev.movementY === 'number' ? ev.movementY : 0;
  const clientX = 'clientX' in ev && typeof ev.clientX === 'number' ? ev.clientX : undefined;
  const clientY = 'clientY' in ev && typeof ev.clientY === 'number' ? ev.clientY : undefined;
  return { movementX, movementY, clientX, clientY };
};

/** Binds pointer/wheel activity to `inputManager.handlePointerActivity()` and mirrors active modality on `<html>`. */
export const bindInputModalityDom = ({
  targetDocument = typeof document !== 'undefined' ? document : null,
  inputManager,
  eventBus = null,
}: BindInputModalityDomOptions): InputUnsubscribe => {
  const syncAttr = (mode: string): void => {
    if (targetDocument?.documentElement?.dataset) {
      targetDocument.documentElement.dataset['inputModality'] = mode;
    }
  };

  syncAttr(inputManager.getMode());

  let lastX: number | null = null;
  let lastY: number | null = null;

  const onPointerActivity = (): void => {
    inputManager.handlePointerActivity();
    syncAttr(inputManager.getMode());
  };

  const onPointerMove = (raw: Event): void => {
    const { movementX, movementY, clientX, clientY } = readPointerCoords(raw);
    const deltaMove = Math.abs(movementX) + Math.abs(movementY);
    const hasCoords = clientX !== undefined && clientY !== undefined;
    const deltaCoords =
      hasCoords && lastX !== null && lastY !== null
        ? Math.abs(clientX - lastX) + Math.abs(clientY - lastY)
        : 0;

    if (hasCoords) {
      lastX = clientX;
      lastY = clientY;
    }

    if (deltaMove >= 2 || deltaCoords >= 3) onPointerActivity();
  };

  const offBus = eventBus
    ? eventBus.on('input:mode-change', (payload: unknown) => {
        const mode =
          payload && typeof payload === 'object' && 'mode' in payload && typeof payload.mode === 'string'
            ? payload.mode
            : '';
        syncAttr(mode || inputManager.getMode());
      })
    : () => {};

  targetDocument?.addEventListener?.('pointerdown', onPointerActivity, { passive: true });
  targetDocument?.addEventListener?.('wheel', onPointerActivity, { passive: true });
  targetDocument?.addEventListener?.('pointermove', onPointerMove, { passive: true });

  return () => {
    offBus();
    targetDocument?.removeEventListener?.('pointerdown', onPointerActivity);
    targetDocument?.removeEventListener?.('wheel', onPointerActivity);
    targetDocument?.removeEventListener?.('pointermove', onPointerMove);
  };
};
