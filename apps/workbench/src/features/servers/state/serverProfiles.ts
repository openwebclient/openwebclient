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

/** Stateful Workbench multi-server profile store backed by `@openwebclient/middleware/client`. */
export interface WorkbenchServerStore {
  list(): readonly ServerProfileEntry[];
  getActive(): ServerProfileEntry | null;
  getNegotiation(): CapabilityNegotiationResult | null;
  upsert(entry: ServerProfileEntry): ServerProfileEntry;
  remove(serverId: string): boolean;
  switchServer(serverId: string): MiddlewareServerSwitchEventDetail | null;
  createClient(fetchImpl?: MiddlewareFetchLike | null): MiddlewareClient | null;
  subscribe(listener: ServerSwitchListener): () => void;
}

const DEFAULT_WORKBENCH_SERVERS: readonly ServerProfileEntry[] = Object.freeze([
  {
    id: 'demo-jellyfin',
    name: 'Demo Jellyfin DI',
    targetUrl: 'https://demo.openwebclient.invalid/jellyfin',
    mode: 'direct',
    flavor: 'jellyfin',
  },
  {
    id: 'demo-ott',
    name: 'Demo Streaming OTT',
    targetUrl: 'https://demo.openwebclient.invalid/ott',
    mode: 'direct',
    flavor: 'ott',
  },
]);

/** Creates the Workbench server profile store with optional persistence and DOM `CustomEvent` dispatch. */
export const createWorkbenchServerStore = (options: {
  readonly storage?: ServerStorageLike | null;
  readonly pageOrigin?: string;
  readonly eventTarget?: EventTarget | null;
} = {}): WorkbenchServerStore => {
  const storage = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  const persisted = readPersistedServerState(storage);
  const initialServers = persisted.servers ?? DEFAULT_WORKBENCH_SERVERS;

  const switcher: ServerSwitcher = createServerSwitcher({
    initialServers,
    ...(persisted.activeId !== undefined ? { activeServerId: persisted.activeId } : {}),
    ...(options.pageOrigin !== undefined ? { pageOrigin: options.pageOrigin } : {}),
    ...(options.eventTarget !== undefined ? { eventTarget: options.eventTarget } : {}),
  });

  const persist = (): void => {
    writePersistedServerState(storage, switcher.getActive()?.id ?? null, switcher.list());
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

  const store: WorkbenchServerStore = {
    list: () => switcher.list(),
    getActive: () => switcher.getActive(),
    getNegotiation,
    upsert(entry) {
      const saved = switcher.upsert(entry);
      persist();
      return saved;
    },
    remove(serverId) {
      if (serverId === 'demo-jellyfin' || serverId === 'demo-ott') return false;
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

export type {
  CapabilityNegotiationResult,
  MiddlewareServerSwitchEventDetail,
  ServerProfileEntry,
};
