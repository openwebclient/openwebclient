import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_NAV_LABELS,
  NAV_LABEL_KEY,
  isNavLabelKey,
  resolveNavLabel,
} from '../navCopy.ts';
import { DEFAULT_NAV_ITEMS, renderUtilityAndProfileHtml } from '../sideNavMarkup.ts';

describe('navCopy', () => {
  it('freezes DEFAULT_NAV_LABELS and validates keys via isNavLabelKey', () => {
    assert.equal(Object.isFrozen(DEFAULT_NAV_LABELS), true);
    for (const key of Object.values(NAV_LABEL_KEY)) {
      assert.equal(isNavLabelKey(key), true);
      assert.ok(DEFAULT_NAV_LABELS[key].length > 0);
    }
    assert.equal(isNavLabelKey('unknown-nav-key'), false);
    assert.equal(isNavLabelKey(undefined), false);
  });

  it('powers DEFAULT_NAV_ITEMS and supports translator overrides', () => {
    assert.equal(DEFAULT_NAV_ITEMS[0]?.label, DEFAULT_NAV_LABELS[NAV_LABEL_KEY.HOME]);
    const custom = resolveNavLabel(NAV_LABEL_KEY.MORE, (key) => (key === 'more' ? 'Más' : undefined));
    assert.equal(custom, 'Más');
    assert.equal(resolveNavLabel(NAV_LABEL_KEY.MENU, () => undefined), 'Menu');

    const html = renderUtilityAndProfileHtml(
      { enabled: true, themeMode: 'dark' },
      null,
      false,
      false,
      (key) => (key === NAV_LABEL_KEY.UTILITY_LAB ? 'Tools' : undefined),
    );
    assert.ok(html.includes('Tools'));
  });
});
