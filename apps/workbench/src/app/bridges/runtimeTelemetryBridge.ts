import { createOpsSignalsClient, type ClientState, type EventBus, type OpsSignalsClient, type ReactiveStore } from '@openwebclient/core';

/** Runtime telemetry and config-bridge handle for Workbench boot. */
export interface WorkbenchTelemetryBridge {
  readonly opsSignals: OpsSignalsClient;
  readonly notifyDeviceTarget: (targetId: string) => void;
  readonly notifyLocation: (href: string) => void;
  readonly dispose: () => void;
}

/** Initializes `opsSignals` and lazily hydrates the runtime-config bridge. */
export const createWorkbenchTelemetryBridge = (
  store: ReactiveStore<ClientState>,
  eventBus: EventBus,
  deviceTargetId: string,
): WorkbenchTelemetryBridge => {
  const signalsMeta = document.querySelector<HTMLMetaElement>('meta[name="ops-signals-url"]')?.content?.trim();
  let runtimeConfigBridge: {
    notifyDeviceTarget: (id: string) => void;
    notifyLocation: (href: string) => void;
    dispose: () => void;
  } | null = null;

  void import('../workbenchRuntimeConfig.ts').then(({ initWorkbenchRuntimeConfig }) => {
    runtimeConfigBridge = initWorkbenchRuntimeConfig({
      store,
      eventBus,
      href: window.location.href,
      deviceTargetId,
      eventTarget: window,
    });
  });

  const opsSignals = createOpsSignalsClient({
    app: 'openclient-workbench',
    targetId: deviceTargetId,
    batchSize: 5,
    flushIntervalMs: 8000,
    endpointUrl: window.location.protocol === 'https:' && signalsMeta ? signalsMeta : null,
  });

  return {
    opsSignals,
    notifyDeviceTarget: (id) => runtimeConfigBridge?.notifyDeviceTarget(id),
    notifyLocation: (href) => runtimeConfigBridge?.notifyLocation(href),
    dispose: () => runtimeConfigBridge?.dispose(),
  };
};
