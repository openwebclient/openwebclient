import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import {
  buildJellyfinSocketUrl,
  computeReconnectDelayMs,
  emitSocketEvent,
  parseSocketMessage,
  unrefTimer,
} from '#transport/socketHelpers';

describe('socketHelpers', () => {
  it('should build wss/ws socket URLs with api_key and deviceId', () => {
    assert.equal(
      buildJellyfinSocketUrl('https://jf.local/media/', 'tok-1', 'dev-9'),
      'wss://jf.local/media/socket?api_key=tok-1&deviceId=dev-9',
    );
    assert.equal(
      buildJellyfinSocketUrl('http://localhost:8096', 'tok-2', 'dev-2'),
      'ws://localhost:8096/socket?api_key=tok-2&deviceId=dev-2',
    );
  });

  it('should parse valid JSON socket payloads, reject malformed frames, and route EventBus events', () => {
    assert.equal(parseSocketMessage(123), null);
    assert.equal(parseSocketMessage('{invalid'), null);
    assert.deepEqual(parseSocketMessage('{"MessageType":"Playstate","Data":{"x":1}}'), {
      MessageType: 'Playstate',
      Data: { x: 1 },
    });

    const bus = createEventBus();
    const seen: string[] = [];
    bus.on('jellyfin:playstate', () => seen.push('playstate'));
    bus.on('jellyfin:command', () => seen.push('command'));
    bus.on('jellyfin:syncplay', () => seen.push('syncplay'));
    bus.on('jellyfin:library-changed', () => seen.push('library-changed'));
    bus.on('jellyfin:sessions', () => seen.push('sessions'));

    emitSocketEvent(bus, 'Playstate', {});
    emitSocketEvent(bus, 'GeneralCommand', {});
    emitSocketEvent(bus, 'SyncPlayCommand', {});
    emitSocketEvent(bus, 'LibraryChanged', {});
    emitSocketEvent(bus, 'Sessions', {});
    assert.deepEqual(seen, ['playstate', 'command', 'syncplay', 'library-changed', 'sessions']);

    let unrefCalled = false;
    unrefTimer({ unref: () => { unrefCalled = true; } });
    assert.equal(unrefCalled, true);
  });

  it('should cap exponential reconnect backoff and apply bounded jitter', () => {
    assert.equal(
      computeReconnectDelayMs(0, { baseMs: 1000, maxDelayMs: 5000, jitterRatio: 0.25, rng: () => 0.5 }),
      1000,
    );
    assert.equal(
      computeReconnectDelayMs(10, { baseMs: 1000, maxDelayMs: 5000, jitterRatio: 0.25, rng: () => 1 }),
      5000,
    );
    assert.equal(
      computeReconnectDelayMs(2, { baseMs: 1000, maxDelayMs: 10000, jitterRatio: 0.25, rng: () => 0 }),
      3000,
    );
  });
});
