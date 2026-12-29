import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canAutoplayHeroPreview, isRuntimeHeroPreviewAllowed } from '../index.ts';

describe('@openwebclient/app-kit/views heroPreviewGate', () => {
  it('suppresses autoplay on consoles, old devices, low memory, reduced motion, and save-data', () => {
    assert.equal(canAutoplayHeroPreview({ clientClass: 'console' }), false);
    assert.equal(canAutoplayHeroPreview({ clientClass: 'desktop', isAnOldDevice: true }), false);
    assert.equal(canAutoplayHeroPreview({ clientClass: 'desktop', lowMemoryMode: true }), false);
    assert.equal(canAutoplayHeroPreview({ clientClass: 'desktop', prefersReducedMotion: true }), false);
    assert.equal(canAutoplayHeroPreview({ clientClass: 'desktop', saveData: true }), false);
    assert.equal(canAutoplayHeroPreview({ clientClass: 'desktop', prefersReducedMotion: false }), true);
  });

  it('evaluates runtime hero preview gate safely without browser globals', () => {
    assert.equal(isRuntimeHeroPreviewAllowed({ clientClass: 'console' }), false);
    assert.equal(isRuntimeHeroPreviewAllowed({ clientClass: 'desktop', featureFlags: { getAll: () => ({ lowMemoryMode: true }) } }), false);
    assert.equal(isRuntimeHeroPreviewAllowed({ clientClass: 'desktop', isAnOldDevice: false }), true);
  });
});
