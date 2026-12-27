import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GOLDEN_WIND_THEME } from '../goldenWindPreset.ts';

describe('theme/goldenWindPreset', () => {
  it('defines immutable Golden Wind palette and brand tokens', () => {
    assert.equal(GOLDEN_WIND_THEME.id, 'golden-wind');
    assert.equal(GOLDEN_WIND_THEME.palette.primary, '#ffd447');
    assert.equal(GOLDEN_WIND_THEME.palette.accent, '#ff2a85');
    assert.equal(GOLDEN_WIND_THEME.palette.highlight, '#00e5ff');
    assert.equal(GOLDEN_WIND_THEME.brand.badgeText, 'VENTO AUREO');
    assert.equal(GOLDEN_WIND_THEME.brand.appName, 'OpenClient');
  });
});
