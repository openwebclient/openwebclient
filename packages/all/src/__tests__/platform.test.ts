import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createIapBillingAdapter,
  installAutomationBridge,
  resolveBillingProvider,
} from '#all/platform';

describe('platform umbrella (OEM IAP billing & automation bridge)', () => {
  it('should resolve OEM IAP billing providers, check trial eligibility, purchase, and handle unavailable stores', async () => {
    assert.equal(resolveBillingProvider('tizen'), 'tizen-checkout');
    assert.equal(resolveBillingProvider('webos'), 'webos-store');
    assert.equal(resolveBillingProvider('playstation'), 'playstation-store');
    assert.equal(resolveBillingProvider('xbox'), 'xbox-store');
    assert.equal(resolveBillingProvider('desktop-web'), 'web-qr');

    const purchasedSkus: string[] = [];
    const tizenBilling = createIapBillingAdapter({
      targetId: 'tizen',
      oemBridge: {
        async getProducts(skus) {
          return skus.map((sku) => ({ sku, priceDisplay: '$11.99', currency: 'USD' }));
        },
        async purchase(sku) {
          purchasedSkus.push(sku);
          return { transactionId: 'tizen-tx-99' };
        },
        async restorePurchases() {
          return [{ sku: 'openclient.plan.tizen-checkout.premium', transactionId: 'tizen-tx-99' }];
        },
      },
    });

    assert.equal(tizenBilling.supportsNativeCheckout, true);
    assert.equal(tizenBilling.checkTrialEligibility({ planId: 'premium', trialDays: 14 }).eligible, true);
    assert.equal(
      tizenBilling.checkTrialEligibility({ planId: 'premium', trialDays: 14, hasRedeemedTrial: true }).eligible,
      false,
    );

    const products = await tizenBilling.listProducts([{ id: 'premium', price: '$11.99/mo', trialDays: 14 }]);
    assert.equal(products[0]?.sku, 'openclient.plan.tizen-checkout.premium');

    const receipt = await tizenBilling.purchasePlan({ planId: 'premium', trialDays: 14 });
    assert.equal(receipt.ok, true);
    assert.equal(receipt.transactionId, 'tizen-tx-99');
    assert.equal(receipt.trialApplied, true);
    assert.deepEqual(purchasedSkus, ['openclient.plan.tizen-checkout.premium']);
    assert.equal((await tizenBilling.restorePurchases()).length, 1);

    const missingBridge = createIapBillingAdapter({ targetId: 'webos', oemBridge: null });
    const failed = await missingBridge.purchasePlan({ planId: 'standard', trialDays: 7 });
    assert.equal(failed.ok, false);
    assert.equal(failed.errorCode, 'OEM_STORE_UNAVAILABLE');
  });

  it('should install and uninstall the opt-in automation diagnostics bridge cleanly', () => {
    const host: Record<string, unknown> = {};
    const { api, uninstall } = installAutomationBridge({
      runtimeGlobal: host,
      target: {
        getRoute: () => '/browse',
        getFocusedId: () => 'card-3',
        getPlaybackMetrics: () => ({ bitrateKbps: 6500 }),
        getFeatureFlags: () => ({ skipIntro: true }),
        dispatchRemoteKey: (k) => ({ handled: k }),
      },
    });

    assert.equal(host['__OPENCLIENT_AUTOMATION__'], api);
    assert.equal(api?.getDiagnosticsSnapshot()['route'], '/browse');
    assert.deepEqual(api?.dispatchRemoteKey('ArrowRight'), { handled: 'ArrowRight' });

    uninstall();
    assert.equal('__OPENCLIENT_AUTOMATION__' in host, false);
  });
});
