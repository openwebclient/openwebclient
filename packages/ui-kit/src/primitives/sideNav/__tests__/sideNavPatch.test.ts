import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { areNavItemsEqual, areProfilesEqual, areUtilityStatesEqual, patchSideNavActivePath } from '../sideNavPatch.ts';

describe('sideNavPatch', () => {
  it('compares nav items, utility states, and profiles shallowly', () => {
    assert.equal(areNavItemsEqual([{ path: '/', label: 'Home' }], [{ path: '/', label: 'Home' }]), true);
    assert.equal(areNavItemsEqual([{ path: '/', label: 'Home' }], [{ path: '/b', label: 'B' }]), false);
    assert.equal(areNavItemsEqual([{ path: '/', label: 'Home', iconSvg: '<svg/>' }], [{ path: '/', label: 'Home', iconSvg: '<svg/>' }]), true);
    assert.equal(areNavItemsEqual([{ path: '/', label: 'Home', iconSvg: '<svg/>' }], [{ path: '/', label: 'Home' }]), false);
    assert.equal(areUtilityStatesEqual({ enabled: true, themeMode: 'dark' }, { enabled: true, themeMode: 'dark' }), true);
    assert.equal(areUtilityStatesEqual({ enabled: true }, { enabled: false }), false);
    assert.equal(areProfilesEqual({ label: 'A', path: '/p' }, { label: 'A', path: '/p' }), true);
    assert.equal(areProfilesEqual({ label: 'A', path: '/p' }, null), false);
    assert.equal(patchSideNavActivePath(null, [], '/', 5), false);
  });
});
