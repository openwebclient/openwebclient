import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createSpatialDomNavigator } from '#src/spatialDom/navigator';
import type { SpatialRectLike } from '#src/spatialDom/types';

describe('createSpatialDomNavigator', () => {
  function makeMockNode(id: string, rect: SpatialRectLike) {
    let focused = false;
    let scrolled = false;
    return {
      id,
      matches: () => true,
      getBoundingClientRect: () => rect,
      focus: () => { focused = true; },
      scrollIntoView: () => { scrolled = true; },
      isFocused: () => focused,
      isScrolled: () => scrolled,
    };
  }

  it('moves focus spatially and traps focus inside modals', () => {
    const left = makeMockNode('left', { left: 0, top: 0, width: 100, height: 50 });
    const right = makeMockNode('right', { left: 140, top: 0, width: 100, height: 50 });
    const modalBtn = makeMockNode('modal', { left: 50, top: 200, width: 100, height: 50 });
    const root = { querySelectorAll: () => [left, right] };
    const modal = { querySelectorAll: () => [modalBtn] };

    const sut = createSpatialDomNavigator({ rootContainer: root });
    sut.focusElement(left);
    const moved = sut.move('right');
    assert.equal(moved, right);
    assert.equal(right.isFocused(), true);
    assert.equal(right.isScrolled(), true);

    sut.setFocusTrap(modal);
    assert.equal(sut.move('right'), modalBtn);
  });
});
