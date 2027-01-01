import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  GUIDED_TOUR_STEP_ID,
  WATCHLIST_ACTION_SOURCE,
  WORKBENCH_BACKEND_FLAVOR,
  WORKBENCH_LAYOUT_MODE,
  WORKBENCH_THEME_MODE,
  WORKBENCH_UTILITY_ACTION,
  isGuidedTourStepId,
  isWatchlistActionSource,
  isWorkbenchBackendFlavor,
  isWorkbenchLayoutMode,
  isWorkbenchThemeMode,
  isWorkbenchUtilityAction,
} from '../enums.ts';

const INVALID_VALUES: ReadonlyArray<unknown> = ['', 'unknown', 'LIGHT', null, undefined, 0, {}, []];

describe('workbench closed-world enums and runtime guards', () => {
  it('freezes all enum objects', () => {
    assert.equal(Object.isFrozen(WORKBENCH_LAYOUT_MODE), true);
    assert.equal(Object.isFrozen(WORKBENCH_THEME_MODE), true);
    assert.equal(Object.isFrozen(WATCHLIST_ACTION_SOURCE), true);
    assert.equal(Object.isFrozen(WORKBENCH_BACKEND_FLAVOR), true);
    assert.equal(Object.isFrozen(WORKBENCH_UTILITY_ACTION), true);
    assert.equal(Object.isFrozen(GUIDED_TOUR_STEP_ID), true);
  });

  it('validates WorkbenchLayoutMode values', () => {
    for (const value of Object.values(WORKBENCH_LAYOUT_MODE)) {
      assert.equal(isWorkbenchLayoutMode(value), true);
    }
    for (const invalid of INVALID_VALUES) {
      assert.equal(isWorkbenchLayoutMode(invalid), false);
    }
  });

  it('validates WorkbenchThemeMode values', () => {
    for (const value of Object.values(WORKBENCH_THEME_MODE)) {
      assert.equal(isWorkbenchThemeMode(value), true);
    }
    for (const invalid of INVALID_VALUES) {
      assert.equal(isWorkbenchThemeMode(invalid), false);
    }
  });

  it('validates WatchlistActionSource values', () => {
    for (const value of Object.values(WATCHLIST_ACTION_SOURCE)) {
      assert.equal(isWatchlistActionSource(value), true);
    }
    for (const invalid of INVALID_VALUES) {
      assert.equal(isWatchlistActionSource(invalid), false);
    }
  });

  it('validates WorkbenchBackendFlavor values', () => {
    for (const value of Object.values(WORKBENCH_BACKEND_FLAVOR)) {
      assert.equal(isWorkbenchBackendFlavor(value), true);
    }
    for (const invalid of INVALID_VALUES) {
      assert.equal(isWorkbenchBackendFlavor(invalid), false);
    }
  });

  it('validates WorkbenchUtilityAction values', () => {
    for (const value of Object.values(WORKBENCH_UTILITY_ACTION)) {
      assert.equal(isWorkbenchUtilityAction(value), true);
    }
    for (const invalid of INVALID_VALUES) {
      assert.equal(isWorkbenchUtilityAction(invalid), false);
    }
  });

  it('validates GuidedTourStepId values', () => {
    for (const value of Object.values(GUIDED_TOUR_STEP_ID)) {
      assert.equal(isGuidedTourStepId(value), true);
    }
    for (const invalid of INVALID_VALUES) {
      assert.equal(isGuidedTourStepId(invalid), false);
    }
  });
});
