import type { EventBus } from '@openwebclient/core';
import { createDeviceContext } from '@openwebclient/platform/deviceContext';
import { bindInputModalityDom, createInputManager, type InputManager } from '@openwebclient/platform/input';
import type { DeviceContext } from '@openwebclient/platform/types';

/** Options for `createPlatformRuntime`. */
export interface PlatformRuntimeOptions {
  readonly eventBus: EventBus;
  readonly initialTargetId?: string | undefined;
  readonly targetDocument?: EventTarget | null | undefined;
}

/** DOM-free platform lifecycle handle owning `deviceContext`, `inputManager`, modality listeners, and `switchDeviceTarget`. */
export interface PlatformRuntime {
  getDeviceContext(): DeviceContext;
  getInputManager(): InputManager;
  attachModalityDom(targetDocument: EventTarget | null): void;
  switchDeviceTarget(targetId: string): DeviceContext;
  dispose(): void;
}

/**
 * Creates a self-contained platform runtime owning `deviceContext`, `inputManager`,
 * optional input-modality DOM listeners, `attachModalityDom()`, `switchDeviceTarget()`, and `dispose()`.
 */
export const createPlatformRuntime = (options: PlatformRuntimeOptions): PlatformRuntime => {
  const { eventBus } = options;
  let currentTargetDocument: EventTarget | null = options.targetDocument ?? null;
  let deviceContext = createDeviceContext({ targetId: options.initialTargetId || 'desktop-web' });
  let inputManager = createInputManager({ eventBus, deviceContext });
  let cleanupModality = () => {};

  const attachModalityDom = (targetDocument: EventTarget | null): void => {
    cleanupModality();
    cleanupModality = () => {};
    currentTargetDocument = targetDocument;
    if (currentTargetDocument) {
      cleanupModality = bindInputModalityDom({ targetDocument: currentTargetDocument, inputManager, eventBus });
    }
  };

  if (currentTargetDocument) {
    attachModalityDom(currentTargetDocument);
  }

  const switchDeviceTarget = (targetId: string): DeviceContext => {
    cleanupModality();
    cleanupModality = () => {};
    deviceContext = createDeviceContext({ targetId });
    inputManager = createInputManager({ eventBus, deviceContext });
    attachModalityDom(currentTargetDocument);
    return deviceContext;
  };

  const dispose = (): void => {
    cleanupModality();
    cleanupModality = () => {};
  };

  return Object.freeze({
    getDeviceContext: () => deviceContext,
    getInputManager: () => inputManager,
    attachModalityDom,
    switchDeviceTarget,
    dispose,
  });
};
