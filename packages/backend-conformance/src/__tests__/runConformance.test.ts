import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createMockConformanceAdapter } from '../mockProvider.ts';
import { runBackendContractConformance } from '../runConformance.ts';

describe('Dual-mode runBackendContractConformance (#170)', () => {
  it('passes all L0 envelope, capability, auth, catalog, playback, and error checks in mock mode', async () => {
    const jfReport = await runBackendContractConformance(
      () => createMockConformanceAdapter({ flavor: 'jellyfin' }),
      { mode: 'mock', throwOnFailure: true },
    );
    assert.equal(jfReport.ok, true);
    assert.equal(jfReport.skipped, false);
    assert.equal(jfReport.failed, 0);
    assert.equal(jfReport.passed, 6);

    const ottReport = await runBackendContractConformance(
      () => createMockConformanceAdapter({ flavor: 'streaming-ott' }),
    );
    assert.equal(ottReport.ok, true);
    assert.equal(ottReport.providerId, 'streaming-ott-in-memory');
  });

  it('gates live mode behind LIVE_PROVIDERS=1 and runs when explicitly enabled', async () => {
    let called = false;
    const skipped = await runBackendContractConformance(
      () => {
        called = true;
        return createMockConformanceAdapter();
      },
      { mode: 'live', env: {} },
    );
    assert.equal(called, false);
    assert.equal(skipped.skipped, true);
    assert.equal(skipped.ok, true);

    await assert.rejects(
      () =>
        runBackendContractConformance(() => createMockConformanceAdapter(), {
          mode: 'live',
          env: {},
          liveGateBehavior: 'throw',
        }),
      /LIVE_PROVIDERS=1/,
    );

    const liveEnabled = await runBackendContractConformance(
      () => createMockConformanceAdapter({ flavor: 'jellyfin' }),
      { mode: 'live', env: { LIVE_PROVIDERS: '1' } },
    );
    assert.equal(liveEnabled.skipped, false);
    assert.equal(liveEnabled.ok, true);
    assert.equal(liveEnabled.mode, 'live');
  });

  it('records failures and throws when throwOnFailure is enabled', async () => {
    const brokenFactory = () => {
      const base = createMockConformanceAdapter();
      return {
        ...base,
        catalog: { async getHomeFeed() { return null; } },
      };
    };

    const report = await runBackendContractConformance(brokenFactory, { mode: 'mock' });
    assert.equal(report.ok, false);
    assert.equal(report.failed, 1);

    await assert.rejects(
      () => runBackendContractConformance(brokenFactory, { mode: 'mock', throwOnFailure: true }),
      /conformance failed/i,
    );
  });
});
