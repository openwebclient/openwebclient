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
});
