import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CHROME_LABEL_KEY,
  CHROME_LABEL_KEYS,
  DEFAULT_CHROME_LABELS,
  isChromeLabelKey,
  resolveChromeCopy,
} from '../chromeCopy.ts';

describe('chromeCopy', () => {
  it('freezes CHROME_LABEL_KEY and DEFAULT_CHROME_LABELS with exhaustive key coverage', () => {
    assert.equal(Object.isFrozen(CHROME_LABEL_KEY), true);
    assert.equal(Object.isFrozen(DEFAULT_CHROME_LABELS), true);
    assert.ok(CHROME_LABEL_KEYS.length >= 30);

    for (const key of CHROME_LABEL_KEYS) {
      assert.equal(isChromeLabelKey(key), true);
      assert.equal(typeof DEFAULT_CHROME_LABELS[key], 'string');
      assert.ok(DEFAULT_CHROME_LABELS[key].length > 0);
      assert.equal(resolveChromeCopy(key), DEFAULT_CHROME_LABELS[key]);
    }

    assert.equal(isChromeLabelKey('uiChrome.unknown'), false);
    assert.equal(isChromeLabelKey(null), false);
  });

  it('resolves custom translator overrides and falls back to DEFAULT_CHROME_LABELS when undefined', () => {
    const t = (key: string): string | undefined =>
      key === CHROME_LABEL_KEY.ERROR_ACTION_RETRY ? 'Reintentar' : undefined;

    assert.equal(resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_RETRY, t), 'Reintentar');
    assert.equal(
      resolveChromeCopy(CHROME_LABEL_KEY.ERROR_ACTION_HOME, t),
      DEFAULT_CHROME_LABELS[CHROME_LABEL_KEY.ERROR_ACTION_HOME],
    );
  });
});
