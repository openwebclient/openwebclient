import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createFeatureFlags } from '#core/featureFlags';

function readProp(value: unknown, key: string): unknown {
  return value && typeof value === 'object' ? Reflect.get(value, key) : undefined;
}

describe('createFeatureFlags', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let sut: ReturnType<typeof createFeatureFlags>;

  beforeEach(() => {
    eventBus = createEventBus();
    sut = createFeatureFlags({
      defaults: { skipIntro: true, liveTv: false },
      platformOverrides: { liveTv: true },
      eventBus,
    });
  });

  it('should merge defaults with platformOverrides and emit flags:updated on mutation', () => {
    const updates: unknown[] = [];
    eventBus.on('flags:updated', (ev) => updates.push(ev));

    assert.equal(sut.isEnabled('skipIntro'), true);
    assert.equal(sut.isEnabled('liveTv'), true);

    sut.setOverride('skipIntro', false);
    assert.equal(sut.isEnabled('skipIntro'), false);
    assert.equal(updates.length, 1);
    assert.equal(readProp(updates[0], 'flagName'), 'skipIntro');
    assert.equal(readProp(updates[0], 'value'), false);
  });
});
