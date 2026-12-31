import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PHOTO_VIEWER_ACTION,
  PHOTO_VIEWER_ATTR,
  PHOTO_VIEWER_EVENT,
  PHOTO_VIEWER_KEY,
} from '../enums.ts';

describe('ui-reader photo viewer enums', () => {
  it('freezes photo viewer protocol constants', () => {
    assert.equal(Object.isFrozen(PHOTO_VIEWER_EVENT), true);
    assert.equal(Object.isFrozen(PHOTO_VIEWER_ACTION), true);
    assert.equal(Object.isFrozen(PHOTO_VIEWER_KEY), true);
    assert.equal(Object.isFrozen(PHOTO_VIEWER_ATTR), true);
    assert.equal(PHOTO_VIEWER_EVENT.ACTION, 'sbc-photo-action');
    assert.equal(PHOTO_VIEWER_ACTION.SLIDESHOW, 'slideshow');
    assert.equal(PHOTO_VIEWER_KEY.ARROW_LEFT, 'ArrowLeft');
    assert.equal(PHOTO_VIEWER_ATTR.ACTION, 'data-action');
  });
});
