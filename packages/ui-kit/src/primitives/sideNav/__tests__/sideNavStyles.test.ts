import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SIDE_NAV_STYLES } from '../sideNavStyles.ts';

describe('sideNavStyles', () => {
  it('defines top-bar, rail, drawer, and bottom-bar host layout rules', () => {
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="top-bar"])'));
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="rail"])'));
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="drawer"][menu-open])'));
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="bottom-bar"])'));
  });

  it('uses a flush-top sculpted glass dock, 52px top-bar height, and unified 34px pill rhythm', () => {
    assert.equal(SIDE_NAV_STYLES.includes('nav::before'), false);
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="top-bar"]){position:sticky;top:0;z-index:50;width:100%;padding:0 .75rem;box-sizing:border-box}'));
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="top-bar"]) nav{flex-direction:row;align-items:center;gap:.85rem;height:52px;min-width:0;width:100%;max-width:1400px;margin:0 auto;padding:0 1.5rem;border:1px solid var(--sbc-border,rgba(255,255,255,.08));border-top:none;border-radius:0 0 20px 20px;background:color-mix(in srgb,var(--sbc-surface-glass,rgba(11,12,16,.88)) 64%,transparent);backdrop-filter:blur(24px) saturate(170%);box-shadow:0 12px 32px rgba(0,0,0,.24)}'));
    assert.equal(SIDE_NAV_STYLES.includes('height:62px'), false);
    assert.ok(
      SIDE_NAV_STYLES.includes(
        ':host([layout="top-bar"]) .brand-home,:host([layout="top-bar"]) .nav-links>button[data-path],:host([layout="top-bar"]) .more-toggle,:host([layout="top-bar"]) .utility-toggle{min-height:34px;padding:.34rem .78rem;border-radius:999px;border-color:transparent;background:transparent;box-sizing:border-box}',
      ),
    );
  });

  it('applies borderless active pill, softened profile button, tablet full-bleed reset, and accessibility fallbacks', () => {
    assert.ok(SIDE_NAV_STYLES.includes('background:var(--sbc-surface-hover,rgba(255,255,255,.11));border-color:transparent;font-weight:600;'));
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="top-bar"]) .profile-btn{width:34px;height:34px;min-width:34px;min-height:34px;border-color:var(--sbc-border,rgba(255,255,255,.10));background:var(--sbc-tint-subtle,rgba(255,255,255,.06))}'));
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="top-bar"]){padding:0}'));
    assert.ok(SIDE_NAV_STYLES.includes('@media (prefers-reduced-transparency:reduce){:host([layout="top-bar"]) nav{background:var(--sbc-surface-deep,#0b0c10)}'));
    assert.ok(SIDE_NAV_STYLES.includes('@media (forced-colors:active)'));
  });

  it('unifies mobile-bar to 52px frosted header height and 34px borderless pill/icon rhythm across mobile layouts', () => {
    assert.ok(SIDE_NAV_STYLES.includes('.mobile-bar{display:none;align-items:center;justify-content:space-between;gap:.75rem;height:52px;padding:0 .9rem;box-sizing:border-box;background:color-mix(in srgb,var(--sbc-surface-glass,rgba(11,12,16,.88)) 64%,transparent);backdrop-filter:blur(24px) saturate(170%);border-bottom:1px solid var(--sbc-border,rgba(255,255,255,.08))}'));
    assert.ok(SIDE_NAV_STYLES.includes('.brand-home{display:inline-flex;align-items:center;gap:.62rem;padding:.24rem .62rem .24rem .34rem;border:1px solid transparent;border-radius:999px;background:transparent;color:inherit;text-decoration:none;cursor:pointer;text-align:start;font-family:inherit;min-height:34px;box-sizing:border-box;'));
    assert.ok(SIDE_NAV_STYLES.includes('.menu-btn,.close-btn,.utility-toggle{display:inline-flex;align-items:center;justify-content:center;gap:.38rem;min-width:34px;min-height:34px;padding:.34rem .72rem;border-radius:999px;border:1px solid transparent;background:transparent;'));
    assert.ok(SIDE_NAV_STYLES.includes('.profile-btn{display:inline-flex;align-items:center;justify-content:center;gap:.38rem;border-radius:999px;padding:0;width:34px;height:34px;min-width:34px;min-height:34px;border:1px solid var(--sbc-border,rgba(255,255,255,.10));background:var(--sbc-tint-subtle,rgba(255,255,255,.06));'));
    assert.ok(SIDE_NAV_STYLES.includes('.mobile-bar{background:var(--sbc-surface-deep,#0b0c10)}'));
  });
});
