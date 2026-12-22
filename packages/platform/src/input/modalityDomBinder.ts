import type { EventBus, Unsubscribe } from '@openwebclient/core/types';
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

/** Binds pointer/wheel activity to `inputManager.handlePointerActivity()` and mirrors active modality on `<html>`. */
export function bindInputModalityDom({
  targetDocument = typeof document !== 'undefined' ? document : null,
  inputManager,
  eventBus = null,
}: BindInputModalityDomOptions): Unsubscribe {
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
    const ev = raw as { movementX?: number; movementY?: number; clientX?: number; clientY?: number };
    const deltaMove = Math.abs(ev.movementX ?? 0) + Math.abs(ev.movementY ?? 0);
    const hasCoords = typeof ev.clientX === 'number' && typeof ev.clientY === 'number';
    const deltaCoords =
      hasCoords && lastX !== null && lastY !== null
        ? Math.abs(ev.clientX! - lastX) + Math.abs(ev.clientY! - lastY)
        : 0;

    if (hasCoords) {
      lastX = ev.clientX!;
      lastY = ev.clientY!;
    }

    if (deltaMove >= 2 || deltaCoords >= 3) onPointerActivity();
  };

  const offBus = eventBus
    ? eventBus.on('input:mode-change', (payload: unknown) => {
        const mode = (payload as { mode?: string } | null)?.mode;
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
}
