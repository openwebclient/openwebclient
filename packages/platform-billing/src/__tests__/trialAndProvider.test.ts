import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateTrialEligibility, resolveBillingProvider } from '#platform-billing/trialAndProvider';

describe('billing/trialAndProvider', () => {
  it('resolves canonical billing providers and enforces trial eligibility rules', () => {
    assert.equal(resolveBillingProvider('tizen'), 'tizen-checkout');
    assert.equal(resolveBillingProvider('webos'), 'webos-store');
    assert.equal(resolveBillingProvider('playstation'), 'playstation-store');
    assert.equal(resolveBillingProvider('xbox'), 'xbox-store');
    assert.equal(resolveBillingProvider('desktop-web'), 'web-qr');

    assert.equal(evaluateTrialEligibility({ planId: 'pro', trialDays: 0 }).eligible, false);
    assert.equal(evaluateTrialEligibility({ planId: 'pro', trialDays: 14, hasRedeemedTrial: true }).eligible, false);
    assert.equal(evaluateTrialEligibility({ planId: 'pro', trialDays: 14, hasPriorSubscription: true }).eligible, false);
    assert.deepEqual(evaluateTrialEligibility({ planId: 'pro', trialDays: 14 }), {
      eligible: true,
      trialDays: 14,
      reason: 'Eligible for 14-day free trial',
    });
  });
});
