import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DISPLAY_DENSITY,
  DISPLAY_DIAGRAM_MODE,
  DISPLAY_HERO_DENSITY,
  DISPLAY_LAYOUT_MODE,
  DISPLAY_LAYOUT_QUERY_MODE,
  DISPLAY_NAV_CHROME,
  DISPLAY_OVERRIDE_SOURCE,
  isDisplayLayoutQueryMode,
} from '../displayEnums.ts';

describe('displayEnums', () => {
  it('freezes display matrix enum maps', () => {
    assert.equal(Object.isFrozen(DISPLAY_LAYOUT_MODE), true);
    assert.equal(Object.isFrozen(DISPLAY_NAV_CHROME), true);
    assert.equal(Object.isFrozen(DISPLAY_DENSITY), true);
    assert.equal(Object.isFrozen(DISPLAY_HERO_DENSITY), true);
    assert.equal(Object.isFrozen(DISPLAY_DIAGRAM_MODE), true);
    assert.equal(Object.isFrozen(DISPLAY_OVERRIDE_SOURCE), true);
    assert.equal(Object.isFrozen(DISPLAY_LAYOUT_QUERY_MODE), true);
    assert.equal(DISPLAY_LAYOUT_MODE.TV_10FT, 'tv-10ft');
    assert.equal(DISPLAY_LAYOUT_QUERY_MODE.AUTO, 'auto');
    assert.equal(isDisplayLayoutQueryMode('auto'), true);
    assert.equal(isDisplayLayoutQueryMode('tv-10ft'), false);
    assert.equal(isDisplayLayoutQueryMode(null), false);
  });
});
