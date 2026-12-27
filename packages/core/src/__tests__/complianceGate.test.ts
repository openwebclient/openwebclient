import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  compareSemver,
  evaluateComplianceGate,
} from '#core/complianceGate';

describe('complianceGate', () => {
  it('should compare semver strings numerically ignoring prerelease suffixes', () => {
    assert.equal(compareSemver('1.2.3', '1.2.4'), -1);
    assert.equal(compareSemver('2.0.0', '1.9.9'), 1);
    assert.equal(compareSemver('v1.5.0-rc1', '1.5.0'), 0);
  });

  it('should evaluate lifecycle & compliance gates in strict priority order (force-update -> session-expired -> tos -> onboarding)', () => {
    const forceUpdate = evaluateComplianceGate({
      currentVersion: '1.1.0',
      minSupportedVersion: '1.2.0',
      sessionExpired: true,
      requiredTosVersion: '2026-01',
      acceptedTosVersion: null,
    });
    assert.equal(forceUpdate.blocked, true);
    assert.equal(forceUpdate.gate, 'force-update');
    assert.equal(forceUpdate.route, '/force-update');

    const expired = evaluateComplianceGate({
      currentVersion: '1.3.0',
      minSupportedVersion: '1.2.0',
      sessionExpired: true,
      requiredTosVersion: '2026-01',
    });
    assert.equal(expired.gate, 'session-expired');
    assert.equal(expired.route, '/session-expired');

    const tos = evaluateComplianceGate({
      currentVersion: '1.3.0',
      minSupportedVersion: '1.2.0',
      requiredTosVersion: '2026-01',
      acceptedTosVersion: '2025-06',
    });
    assert.equal(tos.gate, 'tos');
    assert.equal(tos.route, '/tos');

    const onboarding = evaluateComplianceGate({
      currentVersion: '1.3.0',
      minSupportedVersion: '1.2.0',
      requiredTosVersion: '2026-01',
      acceptedTosVersion: '2026-01',
      onboardingEnabled: true,
      onboardingCompleted: false,
    });
    assert.equal(onboarding.gate, 'onboarding');
    assert.equal(onboarding.route, '/onboarding');

    const clear = evaluateComplianceGate({
      currentVersion: '1.3.0',
      minSupportedVersion: '1.2.0',
      requiredTosVersion: '2026-01',
      acceptedTosVersion: '2026-01',
      onboardingEnabled: true,
      onboardingCompleted: true,
    });
    assert.equal(clear.blocked, false);
    assert.equal(clear.gate, null);
  });
});
