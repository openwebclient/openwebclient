import type { EventBus } from '@openwebclient/core/types';
import {
  buildJellyfinSocketUrl,
  defaultWebSocketFactory,
  emitSocketEvent,
  parseSocketMessage,
  unrefTimer,
  type JellyfinSocketClient,
  type JellyfinSocketMessage,
  type WebSocketLike,
} from './socketHelpers.ts';

export { buildJellyfinSocketUrl };
export type { JellyfinSocketClient, JellyfinSocketMessage, WebSocketLike };

/** Persistent Jellyfin `/socket` client with KeepAlive, backoff reconnect, and EventBus routing. */
export function createJellyfinSocketClient(options: {
  serverUrl: string;
  accessToken: string;
  deviceId?: string;
  eventBus?: EventBus | null;
  webSocketFactory?: (url: string) => WebSocketLike;
  reconnectBaseMs?: number;
  maxReconnectAttempts?: number;
}): JellyfinSocketClient {
  const {
    serverUrl, accessToken, deviceId = 'openclient-device-1', eventBus = null,
    webSocketFactory = defaultWebSocketFactory, reconnectBaseMs = 1000, maxReconnectAttempts = 5,
  } = options;
  const url = buildJellyfinSocketUrl(serverUrl, accessToken, deviceId);

  let ws: WebSocketLike | null = null;
  let connected = false;
  let intentionalClose = false;
  let reconnectCount = 0;
  let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  function clearTimers(): void {
    if (keepAliveTimer !== null) { clearInterval(keepAliveTimer); keepAliveTimer = null; }
    if (reconnectTimer !== null) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  }

  function sendMessage(messageType: string, data?: unknown): boolean {
    if (!ws || !connected) return false;
    ws.send(JSON.stringify({ MessageType: messageType, ...(data !== undefined ? { Data: data } : {}) }));
    return true;
  }

  function handleIncoming(raw: unknown): void {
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
  }

  function connect(): void {
    intentionalClose = false;
    clearTimers();
    ws = webSocketFactory(url);

    ws.addEventListener('open', () => {
      connected = true;
      reconnectCount = 0;
      eventBus?.emit('jellyfin:socket-open', { url });
    });

    ws.addEventListener('message', (ev) => handleIncoming(ev.data));
    ws.addEventListener('close', () => {
      connected = false;
      clearTimers();
      eventBus?.emit('jellyfin:socket-close', { intentional: intentionalClose });
      if (!intentionalClose && reconnectCount < maxReconnectAttempts) {
        const delay = reconnectBaseMs * Math.pow(2, reconnectCount);
        reconnectCount += 1;
        reconnectTimer = setTimeout(() => connect(), delay);
        unrefTimer(reconnectTimer);
      }
    });
  }

  function disconnect(): void {
    intentionalClose = true;
    connected = false;
    clearTimers();
    ws?.close(1000, 'Client disconnect');
    ws = null;
  }

  return Object.freeze({
    url, isConnected: () => connected, connect, disconnect, sendMessage,
    getReconnectCount: () => reconnectCount,
  });
}
