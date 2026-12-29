import {
  createMiddlewareClient,
  createServerSwitcher,
  resolveTransportMode,
  type MiddlewareClient,
  type MiddlewareFetchLike,
  type MiddlewareServerSwitchEventDetail,
  type ServerSwitchListener,
  type ServerSwitcher,
} from '@openwebclient/middleware/client';
import type {
  CapabilityNegotiationResult,
  ServerProfileEntry,
} from '@openwebclient/middleware/protocol';
import {
  readPersistedServerState,
  writePersistedServerState,
  type ServerStorageLike,
} from './serverStorage.ts';

/** Configuration options for `createServerProfileStore`. */
export interface ServerProfileStoreOptions {
  readonly storageKey: string;
  readonly defaultServers: readonly ServerProfileEntry[];
  readonly protectedServerIds?: readonly string[];
  readonly storage?: ServerStorageLike | null;
  readonly pageOrigin?: string;
  readonly eventTarget?: EventTarget | null;
}

/** Stateful multi-server profile store backed by `@openwebclient/middleware/client`. */
export interface ServerProfileStore {
  list(): readonly ServerProfileEntry[];
  getActive(): ServerProfileEntry | null;
  getNegotiation(): CapabilityNegotiationResult | null;
  upsert(entry: ServerProfileEntry): ServerProfileEntry;
  remove(serverId: string): boolean;
  switchServer(serverId: string): MiddlewareServerSwitchEventDetail | null;
  createClient(fetchImpl?: MiddlewareFetchLike | null): MiddlewareClient | null;
  subscribe(listener: ServerSwitchListener): () => void;
}

/** Creates a persistent multi-server profile store with optional DOM `CustomEvent` dispatch. */
export const createServerProfileStore = (
  options: ServerProfileStoreOptions,
): ServerProfileStore => {
  const storage = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  const persisted = readPersistedServerState(storage, options.storageKey);
  const initialServers = persisted.servers ?? options.defaultServers;
  const protectedIds = new Set(options.protectedServerIds ?? []);

  const switcher: ServerSwitcher = createServerSwitcher({
    initialServers,
    ...(persisted.activeId !== undefined ? { activeServerId: persisted.activeId } : {}),
    ...(options.pageOrigin !== undefined ? { pageOrigin: options.pageOrigin } : {}),
    ...(options.eventTarget !== undefined ? { eventTarget: options.eventTarget } : {}),
  });

  const persist = (): void => {
    writePersistedServerState(
      storage,
      options.storageKey,
      switcher.getActive()?.id ?? null,
      switcher.list(),
    );
  };

  const getNegotiation = (): CapabilityNegotiationResult | null => {
    const active = switcher.getActive();
    if (!active) return null;

    return resolveTransportMode({
      targetUrl: active.targetUrl,
      ...(active.gatewayUrl !== undefined ? { gatewayUrl: active.gatewayUrl } : {}),
      preferGateway: active.mode === 'gateway',
      ...(options.pageOrigin !== undefined ? { pageOrigin: options.pageOrigin } : {}),
    });
  };

  const store: ServerProfileStore = {
    list: () => switcher.list(),
    getActive: () => switcher.getActive(),
    getNegotiation,
    upsert(entry) {
      const saved = switcher.upsert(entry);
      persist();
      return saved;
    },
    remove(serverId) {
      if (protectedIds.has(serverId)) return false;
      const removed = switcher.remove(serverId);
      if (removed) persist();
      return removed;
    },
    switchServer(serverId) {
      const detail = switcher.switchServer(serverId, options.pageOrigin);
      if (detail) persist();
      return detail;
    },
    createClient(fetchImpl) {
      const active = switcher.getActive();
      if (!active) return null;

      return createMiddlewareClient({
        targetUrl: active.targetUrl,
        ...(active.gatewayUrl !== undefined ? { gatewayUrl: active.gatewayUrl } : {}),
        preferGateway: active.mode === 'gateway',
        ...(options.pageOrigin !== undefined ? { pageOrigin: options.pageOrigin } : {}),
        ...(fetchImpl !== undefined ? { fetchImpl } : {}),
      });
    },
    subscribe: (listener) => switcher.subscribe(listener),
  };

  return Object.freeze(store);
};
