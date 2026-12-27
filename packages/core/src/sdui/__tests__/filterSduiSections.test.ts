import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createFeatureFlags } from '#core/featureFlags';
import { resolveSduiSections } from '#core/sdui/filterSduiSections';
import type { SduiPageDocument } from '#core/sdui/types';

describe('resolveSduiSections', () => {
  it('should filter by visibility rules, evaluate kill-switches with fallback, apply bandit variants, and guard unknown components', () => {
    const flags = createFeatureFlags({ defaults: { promoKill: false } });
    const doc: SduiPageDocument = {
      schemaVersion: 1,
      layoutId: 'home',
      etag: 'e1',
      sections: [
        {
          id: 'tv-only',
          componentType: 'sbc-carousel',
          visibilityRules: { clientClasses: ['smart-tv'], disableOnLowMemory: true },
        },
        {
          id: 'promo',
          componentType: 'sbc-hero',
          killSwitchKey: 'promoKill',
          fallbackSection: { id: 'promo-fb', componentType: 'sbc-carousel', props: { title: 'Fallback' } },
        },
        {
          id: 'hero-exp',
          componentType: 'sbc-hero',
          experimentKey: 'hero-exp',
          variants: {
            v2: { componentType: 'sbc-carousel', props: { variant: 'v2' } },
          },
        },
        {
          id: 'future-widget',
          componentType: 'sbc-unknown-v99',
        },
      ],
    };

    const res = resolveSduiSections(doc, {
      featureFlags: flags,
      capabilityContext: { clientClass: 'browser', lowMemoryMode: true },
      banditArms: { 'hero-exp': 'v2' },
      allowedComponentTypes: new Set(['sbc-hero', 'sbc-carousel']),
    });

    assert.equal(res.sections.length, 2);
    assert.equal(res.sections[0]?.id, 'promo-fb');
    assert.equal(res.sections[0]?.usedFallback, true);
    assert.equal(res.sections[1]?.componentType, 'sbc-carousel');
    assert.equal(res.sections[1]?.appliedVariantArm, 'v2');
    assert.equal(res.skippedCount, 2);
    assert.equal(res.fallbackCount, 1);
    assert.ok(res.diagnostics.some((d) => d.reason === 'visibility-filtered'));
    assert.ok(res.diagnostics.some((d) => d.reason === 'kill-switch-fallback'));
    assert.ok(res.diagnostics.some((d) => d.reason === 'bandit-variant-applied'));
    assert.ok(res.diagnostics.some((d) => d.reason === 'unknown-component-skipped'));
  });
});
