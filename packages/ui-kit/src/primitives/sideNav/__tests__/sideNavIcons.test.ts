import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CHEVRON_DOWN_SVG,
  CLOSE_ICON_SVG,
  LAB_UTILITY_SVG,
  MENU_ICON_SVG,
  PROFILE_USER_SVG,
  renderRouteIconSvg,
} from '../sideNavIcons.ts';

describe('sideNavIcons', () => {
  it('renders monochrome SVG icons for known and fallback routes', () => {
    for (const icon of [MENU_ICON_SVG, CLOSE_ICON_SVG, CHEVRON_DOWN_SVG, LAB_UTILITY_SVG, PROFILE_USER_SVG]) {
      assert.ok(icon.includes('<svg'));
      assert.ok(icon.includes('aria-hidden="true"'));
    }
    assert.ok(renderRouteIconSvg('/').includes('<svg'));
    assert.ok(renderRouteIconSvg('/open-media').includes('<path'));
    assert.ok(renderRouteIconSvg('/comics').includes('<path'));
    assert.ok(renderRouteIconSvg('/servers').includes('<rect'));
    assert.ok(renderRouteIconSvg('/auth').includes('<path'));
    assert.ok(renderRouteIconSvg('/unknown').includes('<circle'));
  });
});
