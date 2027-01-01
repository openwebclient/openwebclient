import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEVTOOLS_OVERLAY_ATTR, isDevToolsOverlayAttr } from '../devToolsEnums.ts';

describe('devToolsEnums', () => {
  it('freezes DEVTOOLS_OVERLAY_ATTR and validates members with isDevToolsOverlayAttr', () => {
    assert.equal(Object.isFrozen(DEVTOOLS_OVERLAY_ATTR), true);
    assert.equal(DEVTOOLS_OVERLAY_ATTR.OPEN, 'open');
    assert.equal(DEVTOOLS_OVERLAY_ATTR.COMPACT, 'compact');
    assert.equal(isDevToolsOverlayAttr('open'), true);
    assert.equal(isDevToolsOverlayAttr('compact'), true);
    assert.equal(isDevToolsOverlayAttr('closed'), false);
    assert.equal(isDevToolsOverlayAttr(null), false);
  });
});
