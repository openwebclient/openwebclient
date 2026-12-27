import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { bindComponentKillSwitch, isComponentKilled, setComponentFeatureFlags } from '../killSwitch.ts';

describe('killSwitch', () => {
  afterEach(() => {
    setComponentFeatureFlags(null, null);
  });

  it('evaluates kill-switches and reacts to flags:updated bus events', () => {
    let enabled = true;
    const bus: { listener: ((payload: unknown) => void) | null } = { listener: null };
    setComponentFeatureFlags(
      { isEnabled: () => enabled },
      { on: (_ev, fn) => { bus.listener = fn; return () => { bus.listener = null; }; } },
    );

    assert.equal(isComponentKilled('feature.x'), false);
    const seen: boolean[] = [];
    const unsub = bindComponentKillSwitch('feature.x', (k) => seen.push(k));
    assert.deepEqual(seen, [false]);

    bus.listener?.({ flagName: 'other.flag' });
    assert.deepEqual(seen, [false]);

    enabled = false;
    bus.listener?.({ flagName: 'feature.x' });
    assert.deepEqual(seen, [false, true]);
    assert.equal(isComponentKilled('feature.x'), true);

    unsub();
    assert.equal(bus.listener, null);
  });
});
