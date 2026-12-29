import { STORAGE_KEYS } from '@openwebclient/primitives/storage-keys';
import {
  readPersistedServerState as readAppKitPersistedServerState,
  writePersistedServerState as writeAppKitPersistedServerState,
  type PersistedServerState,
  type ServerStorageLike,
} from '@openwebclient/app-kit/servers';
import type { ServerProfileEntry } from '@openwebclient/middleware/protocol';

export type { PersistedServerState, ServerStorageLike };

/** Storage key used for persisting Workbench runtime server profiles. */
export const WORKBENCH_SERVERS_STORAGE_KEY = STORAGE_KEYS.WORKBENCH_SERVERS;

/** Reads and validates persisted server profiles from `storage`, failing safely to `{}`. */
export const readPersistedServerState = (storage: ServerStorageLike | null): PersistedServerState =>
  readAppKitPersistedServerState(storage, WORKBENCH_SERVERS_STORAGE_KEY);

/** Writes active server ID and saved profiles to `storage`, ignoring quota/private-mode errors. */
export const writePersistedServerState = (
  storage: ServerStorageLike | null,
  activeId: string | null,
  servers: readonly ServerProfileEntry[],
): void => {
  writeAppKitPersistedServerState(storage, WORKBENCH_SERVERS_STORAGE_KEY, activeId, servers);
};
