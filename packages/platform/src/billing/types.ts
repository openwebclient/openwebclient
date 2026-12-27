export type BillingProviderKind =
  | 'tizen-checkout'
  | 'webos-store'
  | 'playstation-store'
  | 'xbox-store'
  | 'web-qr';

/** Resolved subscription SKU with localized display price, currency, and trial length. */
export interface BillingProduct {
  planId: string;
  sku: string;
  priceDisplay: string;
  currency: string;
  trialDays: number;
}

/** Outcome of evaluating free-trial eligibility for an account and plan. */
export interface TrialEligibilityResult {
  eligible: boolean;
  trialDays: number;
  reason: string;
}

/** Normalized receipt returned after native OEM or web-QR checkout completes or fails. */
export interface PurchaseReceipt {
  ok: boolean;
  provider: BillingProviderKind;
  planId: string;
  sku: string;
  transactionId: string | null;
  trialApplied: boolean;
  cancelled?: boolean;
  errorCode?: string;
}

/** Low-level OEM store driver interface injected into `createIapBillingAdapter`. */
export interface OemStoreBridge {
  getProducts?(skus: ReadonlyArray<string>): Promise<ReadonlyArray<{ sku: string; priceDisplay?: string; currency?: string }>>;
  purchase?(sku: string): Promise<{ transactionId?: string; cancelled?: boolean }>;
  restorePurchases?(): Promise<ReadonlyArray<{ sku: string; transactionId: string }>>;
}

/** High-level subscription catalog, checkout, and restore contract for UI paywalls. */
export interface IapBillingAdapter {
  readonly provider: BillingProviderKind;
  readonly supportsNativeCheckout: boolean;
  checkTrialEligibility(input: {
    planId: string;
    trialDays: number;
    hasPriorSubscription?: boolean;
    hasRedeemedTrial?: boolean;
  }): TrialEligibilityResult;
  listProducts(plans: ReadonlyArray<{ id: string; price: string; trialDays: number }>): Promise<BillingProduct[]>;
  purchasePlan(input: {
    planId: string;
    trialDays?: number;
    hasPriorSubscription?: boolean;
    hasRedeemedTrial?: boolean;
  }): Promise<PurchaseReceipt>;
  restorePurchases(): Promise<ReadonlyArray<{ sku: string; transactionId: string }>>;
}

/** Structural subset of Samsung Tizen `webapis.billing` callback-based IAP API. */
export interface TizenBillingApiLike {
  getProductsList(
    appId: string,
    countryCode: string,
    pageSize: number,
    pageNumber: number,
    checkValue: string,
    onSuccess: (items: ReadonlyArray<{ ItemID: string; Price?: string; CurrencyID?: string }>) => void,
    onError: (err: unknown) => void,
  ): void;
  buyItem(
    appId: string,
    serverType: string,
    detailJson: string,
    onSuccess: (result: { PayResult?: string; InvoiceID?: string }) => void,
    onError: (err: unknown) => void,
  ): void;
  getUserPurchaseList?(
    appId: string,
    customId: string,
    countryCode: string,
    pageNumber: number,
    checkValue: string,
    onSuccess: (items: ReadonlyArray<{ ItemID: string; InvoiceID: string }>) => void,
    onError: (err: unknown) => void,
  ): void;
}

/** Structural subset of LG webOS `webOS.service.request` Luna bus client for IAP calls. */
export interface WebOsLunaServiceLike {
  request(
    uri: string,
    params: {
      method: string;
      parameters?: Record<string, unknown>;
      onSuccess: (res: Record<string, unknown>) => void;
      onFailure: (err: unknown) => void;
    },
  ): void;
}

/** Promise-based PlayStation/Xbox console store SDK surface wrapped by `createConsoleStoreDriver`. */
export interface ConsoleStoreSdkLike {
  queryCatalog(skus: ReadonlyArray<string>): Promise<ReadonlyArray<{ sku: string; formattedPrice?: string; currencyCode?: string }>>;
  checkout(sku: string): Promise<{ entitlementId?: string; userCancelled?: boolean }>;
  listEntitlements(): Promise<ReadonlyArray<{ sku: string; entitlementId: string }>>;
}
