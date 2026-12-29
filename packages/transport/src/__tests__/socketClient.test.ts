import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createJellyfinSocketClient } from '#transport/socketClient';

describe('createJellyfinSocketClient', () => {
  it('should connect, respond to ForceKeepAlive, route socket events to EventBus, and close cleanly', () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('jellyfin:socket-open', () => events.push('open'));
    bus.on('jellyfin:playstate', () => events.push('playstate'));
    bus.on('jellyfin:socket-close', () => events.push('close'));

    const sent: string[] = [];
    const listeners = new Map<string, Array<(ev: { data?: unknown }) => void>>();

    const client = createJellyfinSocketClient({
      serverUrl: 'https://jf.local',
      accessToken: 'tok-sock',
      deviceId: 'dev-1',
      eventBus: bus,
      webSocketFactory: () => ({
        readyState: 1,
        send: (data: string) => { sent.push(data); },
        close: () => {
          for (const fn of listeners.get('close') ?? []) fn({});
        },
        addEventListener: (type, fn) => {
          const list = listeners.get(type) ?? [];
          list.push(fn);
          listeners.set(type, list);
        },
      }),
    });

    client.connect();
    for (const fn of listeners.get('open') ?? []) fn({});
    assert.equal(client.isConnected(), true);

    for (const fn of listeners.get('message') ?? []) {
      fn({ data: JSON.stringify({ MessageType: 'ForceKeepAlive', Data: 20 }) });
      fn({ data: JSON.stringify({ MessageType: 'Playstate', Data: { Command: 'Pause' } }) });
    }
    assert.ok(sent.some((m) => m.includes('KeepAlive')));
    assert.equal(client.sendMessage('PlaybackStart', { ItemId: 'ep-1' }), true);

    client.disconnect();
    assert.equal(client.isConnected(), false);
    assert.equal(client.sendMessage('KeepAlive'), false);
    assert.deepEqual(events, ['open', 'playstate', 'close']);
  });

  it('should reconnect with jittered backoff cap and re-subscribe state sync on socket-open after reconnect', async () => {
    const bus = createEventBus();
    const openPayloads: unknown[] = [];
    const resubscribed: unknown[] = [];
    bus.on('jellyfin:socket-open', (p) => openPayloads.push(p));
    bus.on('jellyfin:socket-resubscribed', (p) => resubscribed.push(p));

    const sent: string[] = [];
    const sockets: Array<Map<string, Array<(ev: { data?: unknown }) => void>>> = [];
    let onReconnectCount = 0;

    const client = createJellyfinSocketClient({
      serverUrl: 'https://jf.example.invalid',
      accessToken: 'tok-re',
      deviceId: 'dev-re',
      eventBus: bus,
      reconnectBaseMs: 5,
      reconnectMaxDelayMs: 15,
      jitterRatio: 0,
      maxReconnectAttempts: 2,
      onReconnect: () => { onReconnectCount += 1; },
      webSocketFactory: () => {
        const listeners = new Map<string, Array<(ev: { data?: unknown }) => void>>();
        sockets.push(listeners);
        return {
          readyState: 1,
          send: (d: string) => { sent.push(d); },
          close: () => {},
          addEventListener: (type, fn) => {
            const list = listeners.get(type) ?? [];
            list.push(fn);
            listeners.set(type, list);
          },
        };
      },
    });

    client.connect();
    for (const fn of sockets[0]?.get('open') ?? []) fn({});
    assert.equal(sent.length, 0);

    // Unintentional drop triggers reconnect timer
    for (const fn of sockets[0]?.get('close') ?? []) fn({});
    assert.equal(client.getReconnectCount(), 1);
    await new Promise((r) => setTimeout(r, 25));
    assert.equal(sockets.length, 2);

    // Second socket opens -> isReconnect === true triggers SessionsStart re-subscribe + onReconnect
    for (const fn of sockets[1]?.get('open') ?? []) fn({});
    assert.equal(onReconnectCount, 1);
    assert.ok(sent.some((frame) => frame.includes('SessionsStart')));
    assert.equal(resubscribed.length, 1);
    assert.equal(Reflect.get(Object(openPayloads[0]), 'isReconnect'), false);
    assert.equal(Reflect.get(Object(openPayloads[1]), 'isReconnect'), true);
    client.disconnect();
  });
});
