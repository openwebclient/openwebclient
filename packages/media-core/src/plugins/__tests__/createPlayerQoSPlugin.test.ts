import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPluginRegistry } from '@openwebclient/core/pluginRegistry';
import { createPlayerQoSPlugin } from '#src/plugins/createPlayerQoSPlugin';

describe('createPlayerQoSPlugin', () => {
  it('enforces recordMetric config guard and forwards playback:stall metrics', () => {
    assert.throws(() => Reflect.apply(createPlayerQoSPlugin, undefined, [{}]), TypeError);

    const eventBus = createEventBus();
    const registry = createPluginRegistry({ eventBus });
    const qosEvents: Array<{ name: string; payload: unknown }> = [];
    const qos = createPlayerQoSPlugin({
      recordMetric: (name, payload) => qosEvents.push({ name, payload }),
    });
    registry.register(qos);

    eventBus.emit('playback:stall', { qos: { rebufferCount: 1 } });
    assert.equal(qosEvents.length, 1);
    registry.destroyAll();
  });
});
