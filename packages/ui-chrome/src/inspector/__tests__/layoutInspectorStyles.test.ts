import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveDisplayLayout } from '#layout/displayMatrix';
import { LAYOUT_INSPECTOR_STYLES, patchLayoutInspectorReadouts, renderLayoutInspectorMarkup } from '../layoutInspectorStyles.ts';

describe('layoutInspectorStyles', () => {
  it('renders closed trigger and open inspector panel markup', () => {
    assert.ok(LAYOUT_INSPECTOR_STYLES.includes('.panel'));
    const layout = resolveDisplayLayout({ targetId: 'desktop-web' }, { width: 1280, height: 720 });

    const closed = renderLayoutInspectorMarkup({
      open: false,
      layout,
      activePresetId: null,
      boxLeaks: 0,
      shareableQuery: '',
      lastAudit: null,
    });
    assert.equal(closed.includes('Display Matrix Inspector'), false);

    const openHtml = renderLayoutInspectorMarkup({
      open: true,
      layout,
      activePresetId: 'desktop-standard',
      boxLeaks: 0,
      shareableQuery: '?layout=desktop-standard',
      lastAudit: null,
    });
    assert.ok(openHtml.includes('Display Matrix Inspector'));
    assert.ok(openHtml.includes('desktop-standard'));
    assert.equal(patchLayoutInspectorReadouts(null, { open: true, layout, activePresetId: null, boxLeaks: 0, shareableQuery: '', lastAudit: null }), false);
  });
});
