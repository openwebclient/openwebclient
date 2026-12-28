import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_SCALE_RANGE,
  DISPLAY_LAYOUT_MATRIX,
  containerWidthToScale,
  parseLayoutQueryOverride,
  parseLayoutScaleQuery,
  resolveDisplayLayout,
  sampleContinuousScaleSteps,
  scaleToContainerWidth,
} from '../displayMatrix.ts';

describe('[SPEC-LAY-001] displayMatrix', () => {
  it('resolves every non-TV and lean-back TV matrix row deterministically', () => {
    const desktop = { targetId: 'desktop-web', clientClass: 'browser' };
    const tv = { targetId: 'tizen', clientClass: 'smart-tv' };
    const dpad = { targetId: 'custom', inputMode: 'dpad' };

    assert.equal(Object.keys(DISPLAY_LAYOUT_MATRIX).length, 7);

    const mCompact = resolveDisplayLayout(desktop, { width: 390, height: 844 });
    assert.equal(mCompact.mode, 'mobile-compact');
    assert.equal(mCompact.navChrome, 'bottom-bar');
    assert.equal(mCompact.gridColumns, 1);
    assert.equal(mCompact.diagramMode, 'stacked');
    assert.equal(mCompact.strictBinding, true);

    const mLandscape = resolveDisplayLayout(desktop, { width: 800, height: 420 });
    assert.equal(mLandscape.mode, 'mobile-landscape');
    assert.equal(mLandscape.navChrome, 'top-bar-drawer');
    assert.equal(mLandscape.heroDensity, 'compact');

    const tablet = resolveDisplayLayout(desktop, { width: 768, height: 1024 });
    assert.equal(tablet.mode, 'tablet-split');
    assert.equal(tablet.navChrome, 'top-bar-drawer');
    assert.equal(tablet.gridColumns, 2);

    const std = resolveDisplayLayout(desktop, { width: 1280, height: 800 });
    assert.equal(std.mode, 'desktop-standard');
    assert.equal(std.navChrome, 'top-bar');
    assert.equal(std.gridColumns, 3);

    const wide = resolveDisplayLayout(desktop, { width: 1600, height: 900 });
    assert.equal(wide.mode, 'desktop-wide');
    assert.equal(wide.gridColumns, 4);
    assert.equal(wide.heroDensity, 'cinema');

    const shortWide = resolveDisplayLayout(desktop, { width: 1600, height: 480 });
    assert.equal(shortWide.mode, 'desktop-wide');
    assert.equal(shortWide.heroDensity, 'compact');

    const tvCompact = resolveDisplayLayout(tv, { width: 1024, height: 720 });
    assert.equal(tvCompact.mode, 'tv-compact');
    assert.equal(tvCompact.navChrome, 'collapsed-rail');
    assert.equal(tvCompact.gridColumns, 3);
    assert.equal(tvCompact.minHitTargetPx, 48);

    const tv10ft = resolveDisplayLayout(dpad, { width: 1280, height: 720 });
    assert.equal(tv10ft.mode, 'tv-10ft');
    assert.equal(tv10ft.gridColumns, 4);

    const tv4k = resolveDisplayLayout(tv, { width: 1920, height: 1080 });
    assert.equal(tv4k.mode, 'tv-10ft');
    assert.equal(tv4k.gridColumns, 5);
  });

  it('enforces strictBinding, override precedence, and 0->1 scale helpers', () => {
    const desktop = { targetId: 'desktop-web', clientClass: 'browser' };

    assert.equal(parseLayoutQueryOverride('?layout=tv-10ft'), 'tv-10ft');
    assert.equal(parseLayoutQueryOverride('?layout=auto'), 'auto');
    assert.equal(parseLayoutQueryOverride('?layout=unknown'), null);
    assert.equal(parseLayoutQueryOverride(''), null);
    assert.equal(parseLayoutScaleQuery('?layoutScale=0.5'), 0.5);
    assert.equal(parseLayoutScaleQuery('?layoutScale=2.5'), 1);
    assert.equal(parseLayoutScaleQuery('?layoutScale=abc'), null);

    const apiOverride = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, {
      strictBinding: false, overrideMode: 'mobile-compact', querySearch: '?layout=tv-10ft',
    });
    assert.equal(apiOverride.mode, 'mobile-compact');
    assert.equal(apiOverride.overrideSource, 'api');
    assert.equal(apiOverride.isOverridden, true);
    assert.equal(apiOverride.strictBinding, false);

    const queryMode = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, { querySearch: '?layout=tv-10ft' });
    assert.equal(queryMode.mode, 'tv-10ft');
    assert.equal(queryMode.overrideSource, 'query');

    const queryScale = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, { querySearch: '?layoutScale=0.0' });
    assert.equal(queryScale.mode, 'mobile-compact');
    assert.equal(queryScale.containerWidth, 320);

    const queryAuto = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, { querySearch: '?layout=auto&layoutScale=0.0' });
    assert.equal(queryAuto.mode, 'desktop-standard');
    assert.equal(queryAuto.strictBinding, true);

    const strictLocked = resolveDisplayLayout(desktop, { width: 1280, height: 800 }, {
      strictBinding: true, overrideMode: 'mobile-compact', overrideScale: 0, querySearch: '?layout=tv-10ft',
    });
    assert.equal(strictLocked.mode, 'desktop-standard');
    assert.equal(strictLocked.isOverridden, false);

    assert.equal(DEFAULT_SCALE_RANGE.minWidth, 320);
    assert.equal(DEFAULT_SCALE_RANGE.maxWidth, 1920);
    assert.equal(scaleToContainerWidth(-0.5), 320);
    assert.equal(scaleToContainerWidth(0.5), 1120);
    assert.equal(scaleToContainerWidth(2), 1920);
    assert.equal(containerWidthToScale(320), 0);
    assert.equal(containerWidthToScale(1120), 0.5);
    assert.equal(containerWidthToScale(2500), 1);
    assert.equal(containerWidthToScale(Number.NaN), 0);

    const steps = sampleContinuousScaleSteps(11);
    assert.equal(steps.length, 11);
    assert.equal(steps[0]?.width, 320);
    assert.equal(steps[10]?.width, 1920);
  });
});
