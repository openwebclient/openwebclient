import type { EventBus } from '@openwebclient/core/types';

/** Minimal WebSocket transport interface injected for browser sockets or unit test doubles. */
export interface WebSocketLike {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  addEventListener(type: string, listener: (ev: { data?: unknown }) => void): void;
}

/** Parsed JSON envelope exchanged over the Jellyfin `/socket` WebSocket endpoint. */
export interface JellyfinSocketMessage {
  MessageType?: string;
  MessageId?: string;
  Data?: unknown;
}

/** Lifecycle handle for managing a persistent Jellyfin WebSocket connection and outbound frames. */
export interface JellyfinSocketClient {
  readonly url: string;
  isConnected(): boolean;
  connect(): void;
  disconnect(): void;
  sendMessage(messageType: string, data?: unknown): boolean;
  getReconnectCount(): number;
}

export function buildJellyfinSocketUrl(serverUrl: string, accessToken: string, deviceId: string): string {
  const parsed = new URL(serverUrl);
  const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
  const basePath = parsed.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams({ api_key: accessToken, deviceId });
  return `${wsProto}//${parsed.host}${basePath}/socket?${params.toString()}`;
}

export function unrefTimer(timer: unknown): void {
  if (timer && typeof timer === 'object' && 'unref' in timer && typeof timer.unref === 'function') {
    Reflect.apply(timer.unref, timer, []);
  }
}

export function defaultWebSocketFactory(u: string): WebSocketLike {
  const native = new WebSocket(u);
  return {
    get readyState() { return native.readyState; },
    send: (d: string) => native.send(d),
    close: (c?: number, r?: string) => native.close(c, r),
    addEventListener: (t: string, fn: (ev: { data?: unknown }) => void) => {
      native.addEventListener(t, (e) => fn({ data: 'data' in e ? Reflect.get(e, 'data') : undefined }));
    },
  };
}

export function parseSocketMessage(raw: unknown): JellyfinSocketMessage | null {
  if (typeof raw !== 'string') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const rawType = Reflect.get(parsed, 'MessageType');
  const rawData = Reflect.get(parsed, 'Data');

  return {
    ...(typeof rawType === 'string' ? { MessageType: rawType } : {}),
    ...(rawData !== undefined ? { Data: rawData } : {}),
  };
}

export function emitSocketEvent(eventBus: EventBus | null, type: string, data: unknown): void {
  if (type === 'Playstate') eventBus?.emit('jellyfin:playstate', data);
  else if (type === 'GeneralCommand') eventBus?.emit('jellyfin:command', data);
  else if (type === 'SyncPlayGroupUpdate' || type === 'SyncPlayCommand') eventBus?.emit('jellyfin:syncplay', { type, data });
  else if (type === 'LibraryChanged' || type === 'ScheduledTasksInfo') eventBus?.emit('jellyfin:library-changed', { type, data });
  else if (type === 'Sessions') eventBus?.emit('jellyfin:sessions', data);
}
