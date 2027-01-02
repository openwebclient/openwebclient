import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CATALOG_DETAILS_LABEL_KEY,
  CATALOG_DETAILS_LABEL_KEYS,
  CATALOG_LABEL_KEY,
  CATALOG_LABEL_KEYS,
  DEFAULT_CATALOG_DETAILS_LABELS,
  DEFAULT_CATALOG_LABELS,
  isCatalogDetailsLabelKey,
  isCatalogLabelKey,
  resolveCatalogCopy,
  resolveCatalogDetailsCopy,
} from '@openwebclient/ui-catalog';

describe('catalogCopy', () => {
  it('freezes CATALOG_LABEL_KEY and DEFAULT_CATALOG_LABELS with exhaustive key coverage', () => {
    assert.equal(Object.isFrozen(CATALOG_LABEL_KEY), true);
    assert.equal(Object.isFrozen(DEFAULT_CATALOG_LABELS), true);
    assert.ok(CATALOG_LABEL_KEYS.length >= 70);

    for (const key of CATALOG_LABEL_KEYS) {
      assert.equal(isCatalogLabelKey(key), true);
      assert.equal(typeof DEFAULT_CATALOG_LABELS[key], 'string');
      assert.ok(DEFAULT_CATALOG_LABELS[key].length > 0);
      assert.equal(resolveCatalogCopy(key), DEFAULT_CATALOG_LABELS[key]);
    }

    assert.equal(isCatalogLabelKey('catalog.unknown.key'), false);
    assert.equal(isCatalogLabelKey(null), false);
  });

  it('freezes CATALOG_DETAILS_LABEL_KEY and DEFAULT_CATALOG_DETAILS_LABELS with exhaustive key coverage', () => {
    assert.equal(Object.isFrozen(CATALOG_DETAILS_LABEL_KEY), true);
    assert.equal(Object.isFrozen(DEFAULT_CATALOG_DETAILS_LABELS), true);
    assert.ok(CATALOG_DETAILS_LABEL_KEYS.length >= 40);

    for (const key of CATALOG_DETAILS_LABEL_KEYS) {
      assert.equal(isCatalogDetailsLabelKey(key), true);
      assert.equal(typeof DEFAULT_CATALOG_DETAILS_LABELS[key], 'string');
      assert.ok(DEFAULT_CATALOG_DETAILS_LABELS[key].length > 0);
      assert.equal(resolveCatalogDetailsCopy(key), DEFAULT_CATALOG_DETAILS_LABELS[key]);
    }

    assert.equal(isCatalogDetailsLabelKey('catalog.details.unknown'), false);
    assert.equal(isCatalogDetailsLabelKey(null), false);
  });

  it('resolves custom translator overrides with fallback to defaults', () => {
    const t = (key: string): string | undefined =>
      key === CATALOG_LABEL_KEY.FILTER_RESET ? 'Restablecer' : undefined;
    assert.equal(resolveCatalogCopy(CATALOG_LABEL_KEY.FILTER_RESET, t), 'Restablecer');
    assert.equal(
      resolveCatalogCopy(CATALOG_LABEL_KEY.FILTER_TITLE, t),
      DEFAULT_CATALOG_LABELS[CATALOG_LABEL_KEY.FILTER_TITLE],
    );

    const td = (key: string): string | undefined =>
      key === CATALOG_DETAILS_LABEL_KEY.HERO_PREVIEW ? 'Vista previa' : undefined;
    assert.equal(resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_PREVIEW, td), 'Vista previa');
    assert.equal(
      resolveCatalogDetailsCopy(CATALOG_DETAILS_LABEL_KEY.HERO_MORE_INFO, td),
      DEFAULT_CATALOG_DETAILS_LABELS[CATALOG_DETAILS_LABEL_KEY.HERO_MORE_INFO],
    );
  });
});
