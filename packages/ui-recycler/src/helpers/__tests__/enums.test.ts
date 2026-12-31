import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isRecyclerFocusKind,
  isRecyclerNavKey,
  RECYCLER_DATA_ATTR,
  RECYCLER_EVENT,
  RECYCLER_FOCUS_KIND,
  RECYCLER_FOCUS_KINDS,
  RECYCLER_NAV_KEY,
  RECYCLER_NAV_KEYS,
} from '../enums.ts';

describe('ui-recycler enums', () => {
  it('freezes focus kind enum and validates values', () => {
    assert.equal(Object.isFrozen(RECYCLER_FOCUS_KIND), true);
    assert.deepEqual(RECYCLER_FOCUS_KINDS, ['c', 'n']);
    assert.equal(isRecyclerFocusKind('c'), true);
    assert.equal(isRecyclerFocusKind('n'), true);
    assert.equal(isRecyclerFocusKind('other'), false);
    assert.equal(isRecyclerFocusKind(null), false);
  });

  it('freezes nav key enum and validates values', () => {
    assert.equal(Object.isFrozen(RECYCLER_NAV_KEY), true);
    assert.deepEqual(RECYCLER_NAV_KEYS, ['ArrowLeft', 'ArrowRight', 'Home', 'End']);
    assert.equal(isRecyclerNavKey('ArrowLeft'), true);
    assert.equal(isRecyclerNavKey('End'), true);
    assert.equal(isRecyclerNavKey('Escape'), false);
  });

  it('freezes event and data attribute constants', () => {
    assert.equal(Object.isFrozen(RECYCLER_EVENT), true);
    assert.equal(Object.isFrozen(RECYCLER_DATA_ATTR), true);
    assert.equal(RECYCLER_EVENT.SELECT_ITEM, 'sbc-select-item');
    assert.equal(RECYCLER_DATA_ATTR.ID, 'data-id');
    assert.equal(RECYCLER_DATA_ATTR.INDEX, 'data-index');
    assert.equal(RECYCLER_DATA_ATTR.SCROLL, 'data-scroll');
  });
});
