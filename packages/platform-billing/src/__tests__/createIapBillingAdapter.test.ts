import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createIapBillingAdapter } from '#platform-billing/createIapBillingAdapter';
import {
  createConsoleStoreDriver,
  createTizenBillingDriver,
  createWebOsBillingDriver,
} from '#platform-billing/oemBillingDrivers';

describe('createIapBillingAdapter', () => {
  it('wires live Tizen, webOS, and Console OEM billing drivers into createIapBillingAdapter', async () => {
    const tizenBridge = createTizenBillingDriver({
      appId: 'app-1',
      billingApi: {
        getProductsList: (_a, _c, _ps, _pn, _cv, ok) => ok([{ ItemID: 'sku_plus', Price: '$7.99', CurrencyID: 'USD' }]),
        buyItem: (_a, _st, _j, ok) => ok({ PayResult: 'SUCCESS', InvoiceID: 'inv-tizen-1' }),
      },
    });
    const tizenIap = createIapBillingAdapter({ targetId: 'tizen', oemBridge: tizenBridge });
    const receipt = await tizenIap.purchasePlan({ planId: 'plus', trialDays: 14 });
    assert.equal(receipt.ok, true);
    assert.equal(receipt.transactionId, 'inv-tizen-1');

    const webOsBridge = createWebOsBillingDriver({
      appId: 'com.openclient.app',
      lunaService: {
        request: (_u, p) => p.onSuccess(p.method === 'requestPurchase' ? { purchaseId: 'lg-99' } : { products: [], purchases: [] }),
      },
    });
    const lgReceipt = await createIapBillingAdapter({ targetId: 'webos', oemBridge: webOsBridge }).purchasePlan({ planId: 'plus' });
    assert.equal(lgReceipt.transactionId, 'lg-99');

    const consoleBridge = createConsoleStoreDriver({
      storeSdk: {
        queryCatalog: async () => [{ sku: 'sku_plus', formattedPrice: '$9.99', currencyCode: 'USD' }],
        checkout: async () => ({ entitlementId: 'psn-42' }),
        listEntitlements: async () => [{ sku: 'sku_plus', entitlementId: 'psn-42' }],
      },
    });
    const psnReceipt = await createIapBillingAdapter({ targetId: 'playstation', oemBridge: consoleBridge }).purchasePlan({ planId: 'plus' });
    assert.equal(psnReceipt.transactionId, 'psn-42');
  });
});
