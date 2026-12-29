import {
  createServerProfileStore,
  type ServerProfileStore,
} from '@openwebclient/app-kit/servers';
import type { MiddlewareServerSwitchEventDetail } from '@openwebclient/middleware/client';
import type {
  CapabilityNegotiationResult,
  ServerProfileEntry,
} from '@openwebclient/middleware/protocol';
import {
  WORKBENCH_SERVERS_STORAGE_KEY,
  type ServerStorageLike,
} from './serverStorage.ts';

/** Stateful Workbench multi-server profile store backed by `@openwebclient/app-kit/servers`. */
export type WorkbenchServerStore = ServerProfileStore;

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
} = {}): WorkbenchServerStore =>
  createServerProfileStore({
    storageKey: WORKBENCH_SERVERS_STORAGE_KEY,
    defaultServers: DEFAULT_WORKBENCH_SERVERS,
    protectedServerIds: ['demo-jellyfin', 'demo-ott'],
    ...(options.storage !== undefined ? { storage: options.storage } : {}),
    ...(options.pageOrigin !== undefined ? { pageOrigin: options.pageOrigin } : {}),
    ...(options.eventTarget !== undefined ? { eventTarget: options.eventTarget } : {}),
  });

export type {
  CapabilityNegotiationResult,
  MiddlewareServerSwitchEventDetail,
  ServerProfileEntry,
};
