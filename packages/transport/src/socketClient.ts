import type { EventBus } from '@openwebclient/data-types/runtime';
import {
  buildJellyfinSocketUrl,
  computeReconnectDelayMs,
  DEFAULT_JITTER_RATIO,
  DEFAULT_RECONNECT_MAX_DELAY_MS,
  defaultWebSocketFactory,
  emitSocketEvent,
  parseSocketMessage,
  unrefTimer,
  type JellyfinSocketClient,
  type JellyfinSocketMessage,
  type SocketSubscriptionFrame,
  type WebSocketLike,
} from './socketHelpers.ts';

export { buildJellyfinSocketUrl, computeReconnectDelayMs };
export type { JellyfinSocketClient, JellyfinSocketMessage, SocketSubscriptionFrame, WebSocketLike };

const DEFAULT_RECONNECT_SUBSCRIPTIONS: ReadonlyArray<SocketSubscriptionFrame> = Object.freeze([
  { MessageType: 'SessionsStart', Data: '0,1500' },
]);

/** Options for configuring `createJellyfinSocketClient`. */
export interface CreateJellyfinSocketClientOptions {
  serverUrl: string;
  accessToken: string;
  deviceId?: string;
  eventBus?: EventBus | null;
  webSocketFactory?: (url: string) => WebSocketLike;
  reconnectBaseMs?: number;
  reconnectMaxDelayMs?: number;
  jitterRatio?: number;
  rng?: () => number;
  maxReconnectAttempts?: number;
  resubscribeOnReconnect?: boolean;
  reconnectSubscriptions?: ReadonlyArray<SocketSubscriptionFrame>;
  onReconnect?: (client: JellyfinSocketClient) => void | Promise<void>;
}

/** Persistent Jellyfin `/socket` client with KeepAlive, jittered capped backoff, and reconnect re-subscribe. */
export const createJellyfinSocketClient = (options: CreateJellyfinSocketClientOptions): JellyfinSocketClient => {
  const {
    serverUrl, accessToken, deviceId = 'openclient-device-1', eventBus = null,
    webSocketFactory = defaultWebSocketFactory, reconnectBaseMs = 1000,
    reconnectMaxDelayMs = DEFAULT_RECONNECT_MAX_DELAY_MS, jitterRatio = DEFAULT_JITTER_RATIO,
    rng = Math.random, maxReconnectAttempts = 5, resubscribeOnReconnect = true,
    reconnectSubscriptions = DEFAULT_RECONNECT_SUBSCRIPTIONS, onReconnect,
  } = options;
  const url = buildJellyfinSocketUrl(serverUrl, accessToken, deviceId);

  let ws: WebSocketLike | null = null;
  let connected = false;
  let hasOpenedOnce = false;
  let intentionalClose = false;

  let reconnectCount = 0;
  let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = (): void => {
    if (keepAliveTimer !== null) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
    if (reconnectTimer !== null) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  };

  const sendMessage = (messageType: string, data?: unknown): boolean => {
    if (!ws || !connected) return false;
    ws.send(JSON.stringify({ MessageType: messageType, ...(data !== undefined ? { Data: data } : {}) }));
    return true;
  };

  const handleIncoming = (raw: unknown): void => {
    const msg = parseSocketMessage(raw);
    if (!msg) return;

    const type = msg.MessageType || '';
    if (type === 'ForceKeepAlive') {
      const intervalSec = Math.max(5, Math.floor(Number(msg.Data || 30) / 2));
      if (keepAliveTimer !== null) clearInterval(keepAliveTimer);
      keepAliveTimer = setInterval(() => { sendMessage('KeepAlive'); }, intervalSec * 1000);
      unrefTimer(keepAliveTimer);
      sendMessage('KeepAlive');
      return;
    }

    emitSocketEvent(eventBus, type, msg.Data);
  };

  const disconnect = (): void => {
    intentionalClose = true;
    connected = false;
    clearTimers();
    ws?.close(1000, 'Client disconnect');
    ws = null;
  };

  let client: JellyfinSocketClient;

  const handleOpen = (): void => {
    const isReconnect = hasOpenedOnce;
    hasOpenedOnce = true;
    connected = true;
    reconnectCount = 0;
    eventBus?.emit('jellyfin:socket-open', { url, isReconnect });
    if (!isReconnect) return;

    if (resubscribeOnReconnect && reconnectSubscriptions.length > 0) {
      for (const frame of reconnectSubscriptions) sendMessage(frame.MessageType, frame.Data);
      eventBus?.emit('jellyfin:socket-resubscribed', { url, messageTypes: reconnectSubscriptions.map((f) => f.MessageType) });
    }
    if (onReconnect) void Promise.resolve(onReconnect(client)).catch(() => undefined);
  };

  const connect = (): void => {
    intentionalClose = false;
    clearTimers();
    ws = webSocketFactory(url);

    ws.addEventListener('open', handleOpen);
    ws.addEventListener('message', (ev) => handleIncoming(ev.data));
    ws.addEventListener('close', () => {
      connected = false;
      clearTimers();
      eventBus?.emit('jellyfin:socket-close', { intentional: intentionalClose });

      if (!intentionalClose && reconnectCount < maxReconnectAttempts) {
        const delay = computeReconnectDelayMs(reconnectCount, { baseMs: reconnectBaseMs, maxDelayMs: reconnectMaxDelayMs, jitterRatio, rng });
        reconnectCount += 1;
        reconnectTimer = setTimeout(() => connect(), delay);
        unrefTimer(reconnectTimer);
      }
    });
  };

  client = Object.freeze({
    url, isConnected: () => connected, connect, disconnect, sendMessage, getReconnectCount: () => reconnectCount,
  });

  return client;
};
