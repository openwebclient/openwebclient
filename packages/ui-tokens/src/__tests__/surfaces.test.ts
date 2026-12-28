import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SBC_SURFACES_CSS, SBC_SURFACE_TOKENS } from '@openwebclient/ui-tokens/surfaces';

describe('@openwebclient/ui-tokens/surfaces', () => {
  it('exposes layered depth, specular highlight, glassmorphism fallback, and fluid clamp() typography tokens', () => {
    assert.ok(SBC_SURFACE_TOKENS.depth0.includes('--sbc-surface-deep'));
    assert.ok(SBC_SURFACE_TOKENS.depth1.includes('--sbc-surface'));
    assert.ok(SBC_SURFACE_TOKENS.depth2.includes('--sbc-surface-alt'));
    assert.ok(SBC_SURFACE_TOKENS.depth3.includes('--sbc-surface-elevated'));
    assert.ok(SBC_SURFACE_TOKENS.specularTop.includes('--sbc-specular-top'));
    assert.ok(SBC_SURFACE_TOKENS.glassFallback.includes('#14161d'));
    assert.ok(SBC_SURFACE_TOKENS.glassOverlay.includes('--sbc-surface-glass'));
    assert.ok(SBC_SURFACE_TOKENS.typeDisplay.includes('clamp('));
    assert.ok(SBC_SURFACE_TOKENS.typeHeadline.includes('clamp('));
    assert.ok(SBC_SURFACE_TOKENS.typeTitle.includes('clamp('));
    assert.ok(SBC_SURFACE_TOKENS.typeBody.includes('clamp('));
    assert.ok(SBC_SURFACE_TOKENS.typeCaption.includes('clamp('));
  });

  it('renders progressive @supports backdrop-filter glassmorphism with opaque fallback and surface depth classes', () => {
    assert.ok(SBC_SURFACES_CSS.includes('.sbc-surface-1'));
    assert.ok(SBC_SURFACES_CSS.includes('.sbc-surface-2'));
    assert.ok(SBC_SURFACES_CSS.includes('.sbc-surface-3'));
    assert.ok(SBC_SURFACES_CSS.includes('.sbc-glass'));
    assert.ok(SBC_SURFACES_CSS.includes('@supports (backdrop-filter:blur(1px))'));
    assert.ok(SBC_SURFACES_CSS.includes('.sbc-type-display'));
    assert.ok(SBC_SURFACES_CSS.includes('clamp('));
  });
});
