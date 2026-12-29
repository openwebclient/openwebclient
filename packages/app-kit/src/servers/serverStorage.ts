import {
  normalizeOrigin,
  type ServerProfileEntry,
} from '@openwebclient/middleware/protocol';

/** Minimal storage interface decoupled from `window.localStorage` for SSR and unit tests. */
export interface ServerStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Validated server-profile snapshot loaded from or written to `ServerStorageLike`. */
export interface PersistedServerState {
  readonly activeId?: string;
  readonly servers?: readonly ServerProfileEntry[];
}

const parseServerProfileEntry = (item: unknown): ServerProfileEntry | null => {
  if (!item || typeof item !== 'object') return null;

  const id = Reflect.get(item, 'id');
  const name = Reflect.get(item, 'name');
  const targetUrl = Reflect.get(item, 'targetUrl');
  const gatewayUrl = Reflect.get(item, 'gatewayUrl');
  const flavor = Reflect.get(item, 'flavor');

  if (typeof id !== 'string' || typeof name !== 'string' || typeof targetUrl !== 'string') return null;
  if (!normalizeOrigin(targetUrl)) return null;

  const validGateway = typeof gatewayUrl === 'string' && normalizeOrigin(gatewayUrl) ? gatewayUrl : undefined;
  return {
    id,
    name,
    targetUrl,
    ...(validGateway ? { gatewayUrl: validGateway } : {}),
    mode: Reflect.get(item, 'mode') === 'gateway' ? 'gateway' : 'direct',
    flavor: flavor === 'ott' ? 'ott' : 'jellyfin',
  };
};

/** Reads and validates persisted server profiles from `storage` under `storageKey`, failing safely to `{}`. */
export const readPersistedServerState = (
  storage: ServerStorageLike | null,
  storageKey: string,
): PersistedServerState => {
  if (!storage || !storageKey) return {};

  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const activeRaw = Reflect.get(parsed, 'activeId');
    const serversRaw = Reflect.get(parsed, 'servers');
    const validServers: ServerProfileEntry[] = [];

    if (Array.isArray(serversRaw)) {
      for (const item of serversRaw) {
        const entry = parseServerProfileEntry(item);
        if (entry) validServers.push(entry);
      }
    }

    return {
      ...(typeof activeRaw === 'string' ? { activeId: activeRaw } : {}),
      ...(validServers.length > 0 ? { servers: validServers } : {}),
    };
  } catch {
    return {};
  }
};

/** Writes active server ID and saved profiles to `storage` under `storageKey`, ignoring quota errors. */
export const writePersistedServerState = (
  storage: ServerStorageLike | null,
  storageKey: string,
  activeId: string | null,
  servers: readonly ServerProfileEntry[],
): void => {
  if (!storage || !storageKey) return;

  try {
    storage.setItem(storageKey, JSON.stringify({ activeId, servers }));
  } catch {
    return;
  }
};
