import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createErrorManager } from '@openwebclient/core/errorManager/index';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPluginRegistry } from '@openwebclient/core/pluginRegistry';
import { createStreamKeepAlivePlugin } from '#src/plugins/createStreamKeepAlivePlugin';

describe('createStreamKeepAlivePlugin', () => {
  it('renews concurrent stream leases, surfaces 409 eviction as BEX error, and releases on stop', async () => {
    const eventBus = createEventBus();
    const errorManager = createErrorManager({ eventBus });
    const evictedEvents: unknown[] = [];
    const released: Array<string | null | undefined> = [];
    eventBus.on('playback:evicted', (d) => evictedEvents.push(d));

    let shouldEvict = false;
    const plugin = createStreamKeepAlivePlugin({
      intervalMs: 0,
      errorManager,
      windowRef: null,
      renewLease: async () => {
        if (shouldEvict) return { ok: false, evicted: true, reason: 'Limit exceeded' };
        return { ok: true, activeStreams: 1, maxConcurrentStreams: 4 };
      },
      releaseLease: async (args) => { released.push(args.itemId); },
    });

    const registry = createPluginRegistry({ eventBus });
    registry.register(plugin);
    eventBus.emit('playback:loaded', { itemId: 'ep-42', playbackInfo: { sessionToken: 'tok-1' } });
    const r1 = await plugin.tick();
    assert.equal(r1?.ok, true);
    assert.equal(plugin.getLeaseState().renewalCount, 1);

    shouldEvict = true;
    const r2 = await plugin.tick();
    assert.equal(r2?.evicted, true);
    assert.equal(evictedEvents.length, 1);

    eventBus.emit('playback:loaded', { itemId: 'ep-43' });
    eventBus.emit('playback:stopped', {});
    assert.deepEqual(released, ['ep-43']);
    registry.destroyAll();
  });
});
