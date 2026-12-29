import {
  createReactiveRuntimeConfig,
  RUNTIME_CONFIG_EVENTS,
  type ReactiveRuntimeConfigController,
  type ServerConnectionProfile,
} from '@openwebclient/client-env-config';
import type { EventBus, ReactiveStore } from '@openwebclient/core';
import { MIDDLEWARE_SERVER_SWITCH_EVENT } from '@openwebclient/middleware/client';

/** Lifecycle controller bridging Workbench DOM/router/server events to reactive store config. */
interface WorkbenchRuntimeConfigBridge {
  readonly controller: ReactiveRuntimeConfigController;
  getOpsSignalsEndpointUrl(metaUrl?: string | null): string | null;
  notifyDeviceTarget(targetId: string): void;
  notifyLocation(href: string): void;
  dispose(): void;
}

const toConnectionProfile = (
  current: object,
  controller: ReactiveRuntimeConfigController,
): ServerConnectionProfile | null => {
  const id = Reflect.get(current, 'id');
  const name = Reflect.get(current, 'name');
  const serverUrl = Reflect.get(current, 'targetUrl');
  if (typeof id !== 'string' || typeof name !== 'string' || typeof serverUrl !== 'string') return null;

  const gatewayUrl = Reflect.get(current, 'gatewayUrl');
  const mode = Reflect.get(current, 'mode');
  const flavor = Reflect.get(current, 'flavor');
  const activeRoute = controller.getSnapshot().route;

  return {
    id,
    name,
    providerKind: flavor === 'ott' ? 'ott' : 'jellyfin',
    serverUrl,
    viaMiddleware: mode === 'gateway',
    ...(typeof gatewayUrl === 'string' && gatewayUrl ? { middlewareUrl: gatewayUrl } : {}),
    env: activeRoute.env,
  };
};

/** Boots reactive `runtimeConfig` in `store`, forwarding server/device/location lifecycle events. */
export const initWorkbenchRuntimeConfig = (options: {
  readonly store: ReactiveStore;
  readonly eventBus: EventBus;
  readonly href: string | null;
  readonly deviceTargetId: string;
  readonly eventTarget?: EventTarget | null;
}): WorkbenchRuntimeConfigBridge => {
  const controller = createReactiveRuntimeConfig({
    store: options.store,
    eventBus: options.eventBus,
    initialSignals: { href: options.href },
    initialDeviceTargetId: options.deviceTargetId,
  });

  const target = options.eventTarget ?? null;
  const handleServerSwitch = (event: Event): void => {
    const detail: unknown = Reflect.get(event, 'detail');
    if (!detail || typeof detail !== 'object') return;
    const current: unknown = Reflect.get(detail, 'current');
    if (!current || typeof current !== 'object') return;

    const profile = toConnectionProfile(current, controller);
    if (profile) options.eventBus.emit(RUNTIME_CONFIG_EVENTS.SERVER_SWITCHED, profile);
  };

  target?.addEventListener(MIDDLEWARE_SERVER_SWITCH_EVENT, handleServerSwitch);

  return Object.freeze({
    controller,
    getOpsSignalsEndpointUrl(metaUrl?: string | null) {
      const cleanMeta = metaUrl?.trim() || '';
      if (cleanMeta) return cleanMeta;
      return controller.getSnapshot().resolved.config.deployments.workbench.opsSignalsEndpointUrl ?? null;
    },
    notifyDeviceTarget(targetId: string) {
      options.eventBus.emit(RUNTIME_CONFIG_EVENTS.DEVICE_CONTEXT_CHANGED, { targetId });
    },
    notifyLocation(href: string) {
      options.eventBus.emit(RUNTIME_CONFIG_EVENTS.LOCATION_CHANGED, { href });
    },
    dispose() {
      target?.removeEventListener(MIDDLEWARE_SERVER_SWITCH_EVENT, handleServerSwitch);
      controller.dispose();
    },
  });
};
