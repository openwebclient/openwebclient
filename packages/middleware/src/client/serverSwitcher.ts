import type { CapabilityNegotiationResult, ServerProfileEntry } from '../protocol/index.ts';
import { resolveTransportMode } from './capabilityNegotiator.ts';

/** Custom DOM event name emitted when the active runtime server profile switches. */
export const MIDDLEWARE_SERVER_SWITCH_EVENT = 'openclient:server-switch' as const;

/** Detail payload emitted whenever the active server profile changes. */
export interface MiddlewareServerSwitchEventDetail {
  readonly previous: ServerProfileEntry | null;
  readonly current: ServerProfileEntry;
  readonly negotiation: CapabilityNegotiationResult;
}

/** Listener callback invoked synchronously on runtime server switch. */
export type ServerSwitchListener = (detail: MiddlewareServerSwitchEventDetail) => void;

/** Options configuring the runtime server-switcher store and optional DOM event target. */
export interface CreateServerSwitcherOptions {
  readonly initialServers?: readonly ServerProfileEntry[];
  readonly activeServerId?: string | null;
  readonly pageOrigin?: string;
  readonly eventTarget?: EventTarget | null;
}

/** Runtime multi-server profile switcher dispatching typed switch notifications. */
export interface ServerSwitcher {
  list(): readonly ServerProfileEntry[];
  getActive(): ServerProfileEntry | null;
  upsert(entry: ServerProfileEntry): ServerProfileEntry;
  remove(serverId: string): boolean;
  switchServer(serverId: string, pageOriginOverride?: string): MiddlewareServerSwitchEventDetail | null;
  subscribe(listener: ServerSwitchListener): () => void;
}

/** Creates an in-memory runtime server switcher with `openclient:server-switch` event dispatch. */
export const createServerSwitcher = (options: CreateServerSwitcherOptions = {}): ServerSwitcher => {
  const servers = new Map<string, ServerProfileEntry>();
  const listeners = new Set<ServerSwitchListener>();

  for (const entry of options.initialServers ?? []) {
    if (entry.id && entry.targetUrl) {
      servers.set(entry.id, Object.freeze({ ...entry }));
    }
  }

  let activeId: string | null =
    options.activeServerId && servers.has(options.activeServerId)
      ? options.activeServerId
      : [...servers.keys()][0] ?? null;

  const emitSwitch = (detail: MiddlewareServerSwitchEventDetail): void => {
    for (const listener of listeners) {
      listener(detail);
    }
    if (options.eventTarget && typeof CustomEvent === 'function') {
      options.eventTarget.dispatchEvent(new CustomEvent(MIDDLEWARE_SERVER_SWITCH_EVENT, { detail }));
    }
  };

  return Object.freeze({
    list: () =>
      Object.freeze(
        [...servers.values()].map((s) => Object.freeze({ ...s, active: s.id === activeId })),
      ),
    getActive: () => {
      if (!activeId) return null;
      const found = servers.get(activeId);
      return found ? Object.freeze({ ...found, active: true }) : null;
    },
    upsert(entry: ServerProfileEntry): ServerProfileEntry {
      const clean = Object.freeze({ ...entry });
      servers.set(clean.id, clean);
      if (!activeId) activeId = clean.id;
      return clean;
    },
    remove(serverId: string): boolean {
      const removed = servers.delete(serverId);
      if (activeId === serverId) {
        activeId = [...servers.keys()][0] ?? null;
      }
      return removed;
    },
    switchServer(serverId: string, pageOriginOverride?: string): MiddlewareServerSwitchEventDetail | null {
      const target = servers.get(serverId);
      if (!target) return null;

      const previous = activeId ? servers.get(activeId) ?? null : null;
      activeId = serverId;
      const negotiation = resolveTransportMode({
        targetUrl: target.targetUrl,
        ...(target.gatewayUrl !== undefined ? { gatewayUrl: target.gatewayUrl } : {}),
        preferGateway: target.mode === 'gateway',
        ...((pageOriginOverride ?? options.pageOrigin) !== undefined
          ? { pageOrigin: pageOriginOverride ?? options.pageOrigin }
          : {}),
      });

      const current = Object.freeze({ ...target, mode: negotiation.mode, active: true });
      servers.set(serverId, current);
      const detail: MiddlewareServerSwitchEventDetail = Object.freeze({
        previous,
        current,
        negotiation,
      });
      emitSwitch(detail);
      return detail;
    },
    subscribe(listener: ServerSwitchListener): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  });
};
