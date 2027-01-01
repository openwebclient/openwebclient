import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { READER_DEFAULTS } from '../readerDefaults.ts';

describe('READER_DEFAULTS', () => {
  it('freezes canonical reader fallback values', () => {
    assert.equal(Object.isFrozen(READER_DEFAULTS), true);
    assert.equal(READER_DEFAULTS.readingDirection, 'ltr');
    assert.equal(READER_DEFAULTS.format, 'cbz');
    assert.equal(READER_DEFAULTS.detailsPathPrefix, '/details/');
    assert.equal(READER_DEFAULTS.readerPathPrefix, '/reader/');
    assert.equal(READER_DEFAULTS.comicsPath, '/comics');
    assert.equal(READER_DEFAULTS.fitMode, 'height');
    assert.equal(READER_DEFAULTS.hudVisible, true);
  });
});
