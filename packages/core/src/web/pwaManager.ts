import { CORE_EVENT_CHANNELS } from '../eventChannels.ts';
import type { EventBus } from '../types.ts';

/** Structural subset of `ServiceWorkerRegistration` used to detect and activate SW updates. */
export interface ServiceWorkerRegistrationLike {
  readonly waiting?: { postMessage(msg: unknown): void } | null;
  update?(): Promise<unknown>;
  addEventListener?(type: string, fn: () => void): void;
}

/** Structural subset of `navigator.serviceWorker` injected for registration or tests. */
export interface ServiceWorkerContainerLike {
  register(scriptUrl: string, options?: { scope?: string }): Promise<ServiceWorkerRegistrationLike>;
}

/** Versioned cache name and precache URL list describing an offline SPA shell. */
export interface OfflineShellManifest {
  cacheName: string;
  version: string;
  precacheUrls: ReadonlyArray<string>;
}

/** Service-worker registration, update polling, and offline manifest controller. */
export interface PwaManager {
  readonly supported: boolean;
  register(): Promise<{ registered: boolean; reason?: string }>;
  checkForUpdate(): Promise<boolean>;
  applyUpdate(): boolean;
  buildOfflineShellManifest(input: { version: string; assets?: ReadonlyArray<string> }): OfflineShellManifest;
}

/**
 * PWA offline shell & service-worker lifecycle manager supporting
 * base-path-relative SW registration, update detection, and SKIP_WAITING activation.
 */
export const createPwaManager = (options: {
  scriptUrl?: string;
  scope?: string;
  serviceWorker?: ServiceWorkerContainerLike | null;
  eventBus?: EventBus | null;
} = {}): PwaManager => {
  const {
    scriptUrl = './sw.js',
    scope = './',
    eventBus = null,
  } = options;
  const sw: ServiceWorkerContainerLike | null =
    options.serviceWorker !== undefined
      ? options.serviceWorker
      : typeof navigator !== 'undefined' && 'serviceWorker' in navigator
        ? navigator.serviceWorker
        : null;

  let registration: ServiceWorkerRegistrationLike | null = null;

  const register = async (): Promise<{ registered: boolean; reason?: string }> => {
    if (!sw || typeof sw.register !== 'function') {
      return { registered: false, reason: 'SERVICE_WORKER_UNSUPPORTED' };
    }
    try {
      registration = await sw.register(scriptUrl, { scope });
      registration.addEventListener?.('updatefound', () => {
        eventBus?.emit(CORE_EVENT_CHANNELS.PWA_UPDATE_READY, { scriptUrl, scope });
      });
      if (registration.waiting) {
        eventBus?.emit(CORE_EVENT_CHANNELS.PWA_UPDATE_READY, { scriptUrl, scope });
      }
      eventBus?.emit(CORE_EVENT_CHANNELS.PWA_REGISTERED, { scriptUrl, scope });
      return { registered: true };
    } catch (error: unknown) {
      return {
        registered: false,
        reason: error instanceof Error ? error.message : String(error),
      };
    }
  };

  const checkForUpdate = async (): Promise<boolean> => {
    if (!registration?.update) return false;
    await registration.update();
    return Boolean(registration.waiting);
  };

  const applyUpdate = (): boolean => {
    if (!registration?.waiting) return false;
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    eventBus?.emit(CORE_EVENT_CHANNELS.PWA_UPDATE_APPLIED, { scriptUrl });
    return true;
  };

  const buildOfflineShellManifest = (input: {
    version: string;
    assets?: ReadonlyArray<string>;
  }): OfflineShellManifest => {
    const baseAssets = ['./', './index.html', './version.json'];
    const combined = Array.from(new Set([...baseAssets, ...(input.assets ?? [])]));
    return {
      cacheName: `openclient-shell-${input.version}`,
      version: input.version,
      precacheUrls: combined,
    };
  };

  return Object.freeze({
    supported: Boolean(sw && typeof sw.register === 'function'),
    register,
    checkForUpdate,
    applyUpdate,
    buildOfflineShellManifest,
  });
};
