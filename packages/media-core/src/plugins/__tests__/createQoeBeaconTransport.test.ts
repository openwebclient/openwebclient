import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPluginRegistry } from '@openwebclient/core/pluginRegistry';
import { createQoeBeaconTransport } from '#src/plugins/createQoeBeaconTransport';

describe('createQoeBeaconTransport', () => {
  it('retries failed HTTP batches, records exhausted failures, and flushes via sendBeacon on unload', async () => {
    assert.throws(() => createQoeBeaconTransport({ endpointUrl: '' }), /endpointUrl is required/);

    let attempt = 0;
    const sentBeacons: Array<{ url: string; body: unknown }> = [];
    const transport = createQoeBeaconTransport({
      endpointUrl: 'https://qoe.example/beacons',
      batchSize: 10,
      flushIntervalMs: 0,
      maxRetries: 1,
      baseDelayMs: 1,
      sleepImpl: async () => {},
      fetchImpl: async () => {
        attempt += 1;
        if (attempt <= 2) return { ok: false, status: 500 };
        return { ok: true, status: 200 };
      },
      sendBeaconImpl: (url, body) => {
        sentBeacons.push({ url, body });
        return true;
      },
    });

    assert.deepEqual(await transport.flush(), { sent: 0, failed: 0 });

    transport.enqueue('playback:start', { itemId: 'ep-1' });
    assert.equal(transport.getPendingCount(), 1);
    const failed = await transport.flush();
    assert.deepEqual(failed, { sent: 0, failed: 1 });
    assert.equal(transport.getStats().failedCount, 1);

    transport.enqueue('playback:recovered', { itemId: 'ep-1' });
    const ok = await transport.flush();
    assert.deepEqual(ok, { sent: 1, failed: 0 });

    transport.enqueue('playback:stop', { itemId: 'ep-1' });
    const beaconRes = await transport.flush({ useBeacon: true });
    assert.deepEqual(beaconRes, { sent: 1, failed: 0 });
    assert.equal(sentBeacons.length, 1);
    transport.destroy?.();
  });

  it('batches EventBus playback events and flushes automatically at batchSize', async () => {
    const eventBus = createEventBus();
    const posted: Array<{ events: unknown[] }> = [];
    const beaconed: Array<{ url: string; body: unknown }> = [];
    let failFirst = true;

    const transport = createQoeBeaconTransport({
      endpointUrl: 'https://qoe.example.test/v1/beacons',
      batchSize: 2,
      flushIntervalMs: 0,
      maxRetries: 1,
      sleepImpl: async () => {},
      fetchImpl: async (_url, init) => {
        if (failFirst) { failFirst = false; return { ok: false, status: 503 }; }
        posted.push(JSON.parse(init?.body ?? '{}'));
        return { ok: true, status: 202 };
      },
      sendBeaconImpl: (url, body) => {
        beaconed.push({ url, body: JSON.parse(typeof body === 'string' ? body : '{}') });
        return true;
      },
      windowRef: null,
    });

    const registry = createPluginRegistry({ eventBus });
    registry.register(transport);
    eventBus.emit('playback:stall', { rebufferCount: 1 });
    assert.equal(transport.getPendingCount(), 1);
    eventBus.emit('playback:recovered', { rebufferCount: 1 });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(posted.length, 1);
    assert.equal(posted[0]?.events.length, 2);

    transport.enqueue('drm:error', { code: 'DRM_1' });
    const res = await transport.flush({ useBeacon: true });
    assert.equal(res.sent, 1);
    assert.equal(beaconed.length, 1);
    registry.destroyAll();
  });
});
