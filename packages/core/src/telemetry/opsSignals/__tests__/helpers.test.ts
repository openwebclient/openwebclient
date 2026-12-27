import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  attachOpsBrowserListeners,
  computeSessionSampled,
  readJsHeapUsedMb,
  resolveDefaultBeacon,
} from '#core/telemetry/opsSignals/helpers';

describe('opsSignals helpers', () => {
  it('should compute deterministic sampling, resolve beacon overrides, and safely guard Node browser globals', () => {
    assert.equal(computeSessionSampled('sess-1', 1), true);
    assert.equal(computeSessionSampled('sess-1', 0), false);
    assert.equal(
      computeSessionSampled('sess-deterministic', 0.5),
      computeSessionSampled('sess-deterministic', 0.5),
    );

    const customBeacon = () => true;
    assert.equal(resolveDefaultBeacon(customBeacon), customBeacon);
    assert.equal(resolveDefaultBeacon(), null);
    assert.equal(readJsHeapUsedMb(), null);

    const detach = attachOpsBrowserListeners(() => {}, () => {});
    assert.equal(typeof detach, 'function');
    detach();
  });
});
