import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createJellyfinSocketClient } from '#jellyfin/socketClient';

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
});
