import type { EventBus } from '@openwebclient/data-types/runtime';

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

/** Outbound subscription message replayed automatically on `jellyfin:socket-open` after reconnect. */
export interface SocketSubscriptionFrame {
  readonly MessageType: string;
  readonly Data?: unknown;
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

export const DEFAULT_RECONNECT_MAX_DELAY_MS = 30_000;
export const DEFAULT_JITTER_RATIO = 0.25;

/** Computes exponential reconnect delay capped at `maxDelayMs` with bounded symmetric jitter. */
export const computeReconnectDelayMs = (
  attempt: number,
  {
    baseMs = 1000,
    maxDelayMs = DEFAULT_RECONNECT_MAX_DELAY_MS,
    jitterRatio = DEFAULT_JITTER_RATIO,
    rng = Math.random,
  }: { baseMs?: number; maxDelayMs?: number; jitterRatio?: number; rng?: () => number } = {},
): number => {
  const safeBase = Math.max(0, baseMs);
  const safeCap = Math.max(safeBase, maxDelayMs);
  const exp = Math.min(safeCap, safeBase * Math.pow(2, Math.max(0, attempt)));
  const clampedRatio = Math.min(1, Math.max(0, jitterRatio));
  const offset = (Math.min(1, Math.max(0, rng())) * 2 - 1) * (exp * clampedRatio);

  return Math.max(0, Math.min(safeCap, Math.round(exp + offset)));
};

export const buildJellyfinSocketUrl = (serverUrl: string, accessToken: string, deviceId: string): string => {
  const parsed = new URL(serverUrl);
  const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
  const basePath = parsed.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams({ api_key: accessToken, deviceId });
  return `${wsProto}//${parsed.host}${basePath}/socket?${params.toString()}`;
};

export const unrefTimer = (timer: unknown): void => {
  if (timer && typeof timer === 'object' && 'unref' in timer && typeof timer.unref === 'function') {
    Reflect.apply(timer.unref, timer, []);
  }
};

export const defaultWebSocketFactory = (u: string): WebSocketLike => {
  const native = new WebSocket(u);
  return {
    get readyState() { return native.readyState; },
    send: (d: string) => native.send(d),
    close: (c?: number, r?: string) => native.close(c, r),
    addEventListener: (t: string, fn: (ev: { data?: unknown }) => void) => {
      native.addEventListener(t, (e) => fn({ data: 'data' in e ? Reflect.get(e, 'data') : undefined }));
    },
  };
};

export const parseSocketMessage = (raw: unknown): JellyfinSocketMessage | null => {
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
};

export const emitSocketEvent = (eventBus: EventBus | null, type: string, data: unknown): void => {
  if (type === 'Playstate') eventBus?.emit('jellyfin:playstate', data);
  else if (type === 'GeneralCommand') eventBus?.emit('jellyfin:command', data);
  else if (type === 'SyncPlayGroupUpdate' || type === 'SyncPlayCommand') eventBus?.emit('jellyfin:syncplay', { type, data });
  else if (type === 'LibraryChanged' || type === 'ScheduledTasksInfo') eventBus?.emit('jellyfin:library-changed', { type, data });
  else if (type === 'Sessions') eventBus?.emit('jellyfin:sessions', data);
};
