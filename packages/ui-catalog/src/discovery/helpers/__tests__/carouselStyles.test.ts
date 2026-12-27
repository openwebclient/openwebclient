import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CAROUSEL_STYLES } from '../carouselStyles.ts';

describe('discovery/helpers/carouselStyles', () => {
  it('defines horizontal scroll rail, card hover, and livePulse keyframe rules', () => {
    assert.ok(CAROUSEL_STYLES.includes('@keyframes livePulse'));
    assert.ok(CAROUSEL_STYLES.includes('.rail'));
    assert.ok(CAROUSEL_STYLES.includes('.progress-fill'));
  });
});
