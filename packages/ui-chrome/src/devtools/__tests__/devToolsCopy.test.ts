import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_DEVTOOLS_LABELS,
  DEVTOOLS_LABEL_KEY,
  DEVTOOLS_LABEL_KEYS,
  isDevToolsLabelKey,
  resolveDevToolsCopy,
} from '../devToolsCopy.ts';

describe('devToolsCopy', () => {
  it('freezes DEVTOOLS_LABEL_KEY and DEFAULT_DEVTOOLS_LABELS with exhaustive key coverage', () => {
    assert.equal(Object.isFrozen(DEVTOOLS_LABEL_KEY), true);
    assert.equal(Object.isFrozen(DEFAULT_DEVTOOLS_LABELS), true);
    assert.ok(DEVTOOLS_LABEL_KEYS.length >= 40);

    for (const key of DEVTOOLS_LABEL_KEYS) {
      assert.equal(isDevToolsLabelKey(key), true);
      assert.equal(typeof DEFAULT_DEVTOOLS_LABELS[key], 'string');
      assert.ok(DEFAULT_DEVTOOLS_LABELS[key].length > 0);
      assert.equal(resolveDevToolsCopy(key), DEFAULT_DEVTOOLS_LABELS[key]);
    }

    assert.equal(isDevToolsLabelKey('uiChrome.devtools.unknown'), false);
    assert.equal(isDevToolsLabelKey(null), false);
  });

  it('resolves custom translator overrides and falls back to DEFAULT_DEVTOOLS_LABELS when undefined', () => {
    const t = (key: string): string | undefined =>
      key === DEVTOOLS_LABEL_KEY.OVERLAY_CLOSE ? 'Cerrar' : undefined;

    assert.equal(resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_CLOSE, t), 'Cerrar');
    assert.equal(
      resolveDevToolsCopy(DEVTOOLS_LABEL_KEY.OVERLAY_TRIGGER, t),
      DEFAULT_DEVTOOLS_LABELS[DEVTOOLS_LABEL_KEY.OVERLAY_TRIGGER],
    );
  });
});
