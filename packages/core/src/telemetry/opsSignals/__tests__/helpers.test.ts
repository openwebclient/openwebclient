import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  attachOpsBrowserListeners,
  computeSessionSampled,
  readJsHeapUsedMb,
  resolveDefaultBeacon,
} from '#core/telemetry/opsSignals/helpers';
import {
  CLIENT_OPS_SIGNAL_KIND,
  isClientOpsSignalKind,
} from '#core/telemetry/opsSignals/constants';

describe('opsSignals helpers', () => {
  it('freezes CLIENT_OPS_SIGNAL_KIND and validates kinds via isClientOpsSignalKind', () => {
    assert.equal(Object.isFrozen(CLIENT_OPS_SIGNAL_KIND), true);
    assert.equal(isClientOpsSignalKind(CLIENT_OPS_SIGNAL_KIND.WEB_VITAL), true);
    assert.equal(isClientOpsSignalKind(CLIENT_OPS_SIGNAL_KIND.RUNTIME_ERROR), true);
    assert.equal(isClientOpsSignalKind('unknown_kind'), false);
    assert.equal(isClientOpsSignalKind(42), false);
  });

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
