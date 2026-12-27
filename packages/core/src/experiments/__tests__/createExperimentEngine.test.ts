import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '#core/eventBus';
import { createExperimentEngine } from '#core/experiments/createExperimentEngine';
import { createFeatureFlags } from '#core/featureFlags';

describe('createExperimentEngine', () => {
  it('should register experiments, deduplicate exposure events, record rewards, sync priors, and honor kill-switches', () => {
    const bus = createEventBus();
    const flags = createFeatureFlags({ defaults: { heroKill: true } });
    const exposures: unknown[] = [];
    const rewards: unknown[] = [];
    bus.on('experiment:exposure', (e) => exposures.push(e));
    bus.on('experiment:reward', (e) => rewards.push(e));

    const engine = createExperimentEngine({ eventBus: bus, featureFlags: flags, rng: () => 0.5 });
    assert.throws(
      () => engine.registerExperiment({ id: '', algorithm: 'deterministic-ab', arms: [] }),
      TypeError,
    );

    engine.registerExperiment({
      id: 'hero-layout',
      algorithm: 'deterministic-ab',
      killSwitchFlag: 'heroKill',
      arms: [
        { id: 'control', weight: 1, payload: { layout: 'classic' } },
        { id: 'cinema', weight: 1, payload: { layout: 'cinema' } },
      ],
    });

    assert.equal(engine.assign('missing', 'u1'), null);

    const a1 = engine.assign('hero-layout', 'user-1');
    const a2 = engine.assign('hero-layout', 'user-1');
    assert.ok(a1 && a2);
    assert.equal(a1.armId, a2.armId);
    assert.equal(a1.killed, false);
    assert.equal(exposures.length, 1);

    assert.equal(engine.recordReward('hero-layout', a1.armId, 1), true);
    assert.equal(engine.recordReward('hero-layout', 'nonexistent', 1), false);
    assert.equal(rewards.length, 1);

    assert.equal(engine.syncPriors('hero-layout', [{ id: 'cinema', impressions: 20, rewards: 15 }]), true);
    const stats = engine.getArmStats('hero-layout');
    assert.equal(stats.find((s) => s.id === 'cinema')?.meanReward, 0.75);

    flags.setOverride('heroKill', false);
    const killed = engine.assign('hero-layout', 'user-99');
    assert.equal(killed?.killed, true);
    assert.equal(killed?.armId, 'control');
  });
});
