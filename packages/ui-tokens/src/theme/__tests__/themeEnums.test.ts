import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BRAND_ACCENT_MOTIF,
  isBrandAccentMotif,
  isThemePolarity,
  isThemePresetId,
  isThemeStylingVariant,
  THEME_POLARITY,
  THEME_PRESET_ID,
  THEME_STYLING_VARIANT,
} from '../themeEnums.ts';

describe('themeEnums', () => {
  it('freezes enum maps and validates canonical values via runtime guards', () => {
    assert.equal(Object.isFrozen(THEME_POLARITY), true);
    assert.equal(Object.isFrozen(THEME_STYLING_VARIANT), true);
    assert.equal(Object.isFrozen(THEME_PRESET_ID), true);
    assert.equal(Object.isFrozen(BRAND_ACCENT_MOTIF), true);

    assert.equal(isThemePolarity(THEME_POLARITY.DARK), true);
    assert.equal(isThemePolarity('sepia'), false);
    assert.equal(isThemeStylingVariant(THEME_STYLING_VARIANT.CINEMA), true);
    assert.equal(isThemeStylingVariant('unknown'), false);
    assert.equal(isThemePresetId(THEME_PRESET_ID.MIDNIGHT_CINEMA), true);
    assert.equal(isThemePresetId('nonexistent'), false);
    assert.equal(isBrandAccentMotif(BRAND_ACCENT_MOTIF.BAROQUE_GOLD), true);
    assert.equal(isBrandAccentMotif(null), false);
  });
});
