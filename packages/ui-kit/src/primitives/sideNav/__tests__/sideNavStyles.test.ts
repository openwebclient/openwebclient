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

  it('uses a single frosted nav layer, 52px top-bar height, and unified 34px pill rhythm', () => {
    assert.equal(SIDE_NAV_STYLES.includes('nav::before'), false);
    assert.ok(SIDE_NAV_STYLES.includes(':host([layout="top-bar"]) nav{flex-direction:row;align-items:center;gap:.85rem;height:52px;'));
    assert.equal(SIDE_NAV_STYLES.includes('height:62px'), false);
    assert.ok(
      SIDE_NAV_STYLES.includes(
        ':host([layout="top-bar"]) .brand-home,:host([layout="top-bar"]) .nav-links>button[data-path],:host([layout="top-bar"]) .more-toggle,:host([layout="top-bar"]) .utility-toggle{min-height:34px;padding:.34rem .78rem;border-radius:999px;border-color:transparent;background:transparent;box-sizing:border-box}',
      ),
    );
  });
});
