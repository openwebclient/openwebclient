import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONSENT_CATEGORY,
  createConsentManager,
  isConsentCategory,
} from '#core/consentManager';
import { createEventBus } from '#core/eventBus';

describe('createConsentManager', () => {
  it('freezes CONSENT_CATEGORY and validates categories via isConsentCategory', () => {
    assert.equal(Object.isFrozen(CONSENT_CATEGORY), true);
    assert.equal(isConsentCategory(CONSENT_CATEGORY.NECESSARY), true);
    assert.equal(isConsentCategory(CONSENT_CATEGORY.ANALYTICS), true);
    assert.equal(isConsentCategory('marketing'), false);
    assert.equal(isConsentCategory(undefined), false);
  });

  it('should always permit necessary category, enforce CCPA opt-out on advertising, and sync OneTrust and TCF v2.2 payloads', async () => {
    const bus = createEventBus();
    const updates: unknown[] = [];
    bus.on('consent:updated', (snap) => updates.push(snap));

    const mgr = createConsentManager({
      eventBus: bus,
      oneTrust: { OptanonActiveGroups: ',C0001,C0002,C0004,' },
      tcfApi: (_cmd, _ver, cb) => {
        cb({ gdprApplies: true, tcString: 'CP_TCF_TOKEN', purpose: { consents: { '7': true, '5': false, '3': true } } }, true);
      },
    });

    assert.equal(mgr.canTrack('necessary'), true);
    mgr.setCategoryConsent('necessary', false);
    assert.equal(mgr.canTrack('necessary'), true);

    mgr.setCategoryConsent('analytics', false);
    assert.equal(mgr.canTrack('analytics'), false);

    await mgr.syncFromCmp();
    assert.equal(mgr.getSnapshot().gdprApplies, true);
    assert.equal(mgr.getSnapshot().tcString, 'CP_TCF_TOKEN');
    assert.equal(mgr.canTrack('analytics'), true);
    assert.equal(mgr.canTrack('personalization'), false);
    assert.equal(mgr.canTrack('advertising'), true);

    mgr.setCcpaDoNotSell(true);
    assert.equal(mgr.canTrack('advertising'), false);
    assert.ok(updates.length >= 3);
  });
});
