import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createConsoleStoreDriver,
  createTizenBillingDriver,
  createWebOsBillingDriver,
} from '#platform-billing/oemBillingDrivers';

describe('OEM Billing Drivers (Tizen, webOS, Console Store)', () => {
  it('queries catalog, purchases, restores purchases, and rejects with Error on Tizen OEM failure callbacks', async () => {
    let shouldFail = false;
    const driver = createTizenBillingDriver({
      appId: 'app-tizen',
      billingApi: {
        getProductsList(_app, _cc, _ps, _pn, _t, ok, fail) {
          if (shouldFail) return fail('TIZEN_ERR');
          ok([{ ItemID: 'pro-mo', Price: '$9.99', CurrencyID: 'USD' }]);
        },
        buyItem(_app, _srv, _payload, ok, fail) {
          if (shouldFail) return fail(new Error('BUY_FAIL'));
          ok({ InvoiceID: 'inv-1', PayResult: 'SUCCESS' });
        },
        getUserPurchaseList(_app, _uid, _cc, _pn, _t, ok, fail) {
          if (shouldFail) return fail('RESTORE_ERR');
          ok([{ ItemID: 'pro-mo', InvoiceID: 'inv-1' }]);
        },
      },
    });

    assert.ok(driver.getProducts && driver.purchase && driver.restorePurchases);
    const { getProducts, purchase, restorePurchases } = driver;
    const products = await getProducts(['pro-mo']);
    assert.deepEqual(products, [{ sku: 'pro-mo', priceDisplay: '$9.99', currency: 'USD' }]);
    assert.deepEqual(await purchase('pro-mo'), { transactionId: 'inv-1', cancelled: false });
    assert.deepEqual(await restorePurchases(), [{ sku: 'pro-mo', transactionId: 'inv-1' }]);

    shouldFail = true;
    await assert.rejects(() => getProducts(['pro-mo']), /TIZEN_ERR/);
    await assert.rejects(() => purchase('pro-mo'), /BUY_FAIL/);
    await assert.rejects(() => restorePurchases(), /RESTORE_ERR/);

    const withoutRestore = createTizenBillingDriver({
      appId: 'app-tizen',
      billingApi: { getProductsList() {}, buyItem() {} },
    });
    assert.ok(withoutRestore.restorePurchases);
    assert.deepEqual(await withoutRestore.restorePurchases(), []);
  });

  it('maps webOS Luna IAP service product list, purchase, restore, and failure callbacks', async () => {
    let failNext = false;
    const driver = createWebOsBillingDriver({
      appId: 'com.openclient.tv',
      lunaService: {
        request(_uri, opts) {
          if (failNext) return opts.onFailure('LUNA_TIMEOUT');
          if (opts.method === 'getProductList') {
            return opts.onSuccess({ products: [{ productId: 'plus', price: '$7.99', currency: 'USD' }] });
          }
          if (opts.method === 'requestPurchase') {
            return opts.onSuccess({ purchaseId: 'lg-tx-1', cancelled: false });
          }
          return opts.onSuccess({ purchases: [{ productId: 'plus', purchaseId: 'lg-tx-1' }] });
        },
      },
    });

    assert.ok(driver.getProducts && driver.purchase && driver.restorePurchases);
    const { getProducts, purchase, restorePurchases } = driver;
    assert.deepEqual(await getProducts(['plus']), [{ sku: 'plus', priceDisplay: '$7.99', currency: 'USD' }]);
    assert.deepEqual(await purchase('plus'), { transactionId: 'lg-tx-1', cancelled: false });
    assert.deepEqual(await restorePurchases(), [{ sku: 'plus', transactionId: 'lg-tx-1' }]);

    failNext = true;
    await assert.rejects(() => purchase('plus'), /LUNA_TIMEOUT/);
  });

  it('bridges console catalog queries, checkout, and entitlements', async () => {
    const driver = createConsoleStoreDriver({
      storeSdk: {
        async queryCatalog() {
          return [{ sku: 'ultra', formattedPrice: '$14.99', currencyCode: 'USD' }];
        },
        async checkout() {
          return { entitlementId: 'ent-9', userCancelled: true };
        },
        async listEntitlements() {
          return [{ sku: 'ultra', entitlementId: 'ent-9' }];
        },
      },
    });

    assert.ok(driver.getProducts && driver.purchase && driver.restorePurchases);
    assert.deepEqual(await driver.getProducts(['ultra']), [{ sku: 'ultra', priceDisplay: '$14.99', currency: 'USD' }]);
    assert.deepEqual(await driver.purchase('ultra'), { transactionId: 'ent-9', cancelled: true });
    assert.deepEqual(await driver.restorePurchases(), [{ sku: 'ultra', transactionId: 'ent-9' }]);
  });
});
