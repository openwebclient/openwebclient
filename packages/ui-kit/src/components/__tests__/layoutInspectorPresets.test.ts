import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveDisplayLayout } from '#layout/displayMatrix';
import {
  buildLayoutInspectorQuery,
  findLayoutInspectorPreset,
  LAYOUT_BREAKPOINT_TICKS,
  LAYOUT_INSPECTOR_PRESETS,
  syncLayoutInspectorUrl,
} from '../layoutInspectorPresets.ts';

describe('layoutInspectorPresets', () => {
  it('exposes device presets and breakpoint ticks', () => {
    assert.ok(LAYOUT_BREAKPOINT_TICKS.includes(320));
    assert.ok(LAYOUT_INSPECTOR_PRESETS.length >= 7);
    const tv = findLayoutInspectorPreset('tv-1080p');
    assert.equal(tv?.width, 1920);
    assert.equal(findLayoutInspectorPreset('missing'), null);
  });

  it('builds shareable query strings only when strictBinding is false and layout is overridden', () => {
    const autoLayout = resolveDisplayLayout({ targetId: 'desktop-web' }, { width: 1280, height: 720 });
    assert.equal(buildLayoutInspectorQuery(autoLayout, '?foo=bar&layout=tv-10ft'), '?foo=bar');

    const overrideLayout = resolveDisplayLayout(
      { targetId: 'desktop-web' },
      { width: 1280, height: 720 },
      { strictBinding: false, overrideMode: 'mobile-compact' },
    );
    const q = buildLayoutInspectorQuery(overrideLayout);
    assert.ok(q.includes('layout=mobile-compact'));
    assert.equal(syncLayoutInspectorUrl(q), false);
  });
});
