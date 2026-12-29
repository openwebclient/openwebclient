import type { EventBus, Unsubscribe } from '@openwebclient/data-types/runtime';
import type { InputManager } from './types.ts';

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
  eventBus?: EventBus | null;
}

const readNum = (obj: object, key: string): number | undefined => {
  const val = Reflect.get(obj, key);
  return typeof val === 'number' ? val : undefined;
};

/** Binds pointer/wheel activity to `inputManager.handlePointerActivity()` and mirrors active modality on `<html>`. */
export const bindInputModalityDom = ({
  targetDocument = typeof document !== 'undefined' ? document : null,
  inputManager,
  eventBus = null,
}: BindInputModalityDomOptions): Unsubscribe => {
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
    const moveX = readNum(raw, 'movementX') ?? 0;
    const moveY = readNum(raw, 'movementY') ?? 0;
    const clientX = readNum(raw, 'clientX');
    const clientY = readNum(raw, 'clientY');

    const deltaMove = Math.abs(moveX) + Math.abs(moveY);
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
        const mode = payload && typeof payload === 'object' ? Reflect.get(payload, 'mode') : undefined;
        syncAttr(typeof mode === 'string' && mode ? mode : inputManager.getMode());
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
