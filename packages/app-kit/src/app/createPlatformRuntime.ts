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
  switchDeviceTarget(targetId: string): DeviceContext;
  dispose(): void;
}

/**
 * Creates a self-contained platform runtime owning `deviceContext`, `inputManager`,
 * optional input-modality DOM listeners, `switchDeviceTarget()`, and `dispose()`.
 */
export const createPlatformRuntime = (options: PlatformRuntimeOptions): PlatformRuntime => {
  const { eventBus, targetDocument = null } = options;
  let deviceContext = createDeviceContext({ targetId: options.initialTargetId || 'desktop-web' });
  let inputManager = createInputManager({ eventBus, deviceContext });
  let cleanupModality = targetDocument
    ? bindInputModalityDom({ targetDocument, inputManager, eventBus })
    : () => {};

  const switchDeviceTarget = (targetId: string): DeviceContext => {
    cleanupModality();
    deviceContext = createDeviceContext({ targetId });
    inputManager = createInputManager({ eventBus, deviceContext });
    cleanupModality = targetDocument
      ? bindInputModalityDom({ targetDocument, inputManager, eventBus })
      : () => {};
    return deviceContext;
  };

  const dispose = (): void => {
    cleanupModality();
    cleanupModality = () => {};
  };

  return Object.freeze({
    getDeviceContext: () => deviceContext,
    getInputManager: () => inputManager,
    switchDeviceTarget,
    dispose,
  });
};
