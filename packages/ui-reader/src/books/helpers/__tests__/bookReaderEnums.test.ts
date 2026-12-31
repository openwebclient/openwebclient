import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BOOK_READER_ACTION,
  BOOK_READER_ATTR,
  BOOK_READER_DIRECTIONS,
  BOOK_READER_EVENT,
  BOOK_READER_FIT_MODE,
  BOOK_READER_FIT_MODES,
  BOOK_READER_FORMATS,
  BOOK_READER_KEY,
  BOOK_READER_MODES,
  BOOK_READER_ZONES,
  isBookReaderDirection,
  isBookReaderFitMode,
  isBookReaderFormat,
  isBookReaderMode,
  isBookReaderZone,
} from '../bookReaderEnums.ts';

describe('bookReaderEnums', () => {
  it('freezes closed-world enums and validates guards', () => {
    assert.equal(Object.isFrozen(BOOK_READER_FIT_MODE), true);
    assert.deepEqual(BOOK_READER_FIT_MODES, ['height', 'width', 'custom']);
    assert.equal(isBookReaderFitMode('height'), true);
    assert.equal(isBookReaderFitMode('invalid'), false);

    assert.deepEqual(BOOK_READER_FORMATS, ['epub', 'pdf', 'cbz', 'cbr']);
    assert.equal(isBookReaderFormat('cbz'), true);
    assert.equal(isBookReaderFormat('mobi'), false);

    assert.deepEqual(BOOK_READER_DIRECTIONS, ['ltr', 'rtl']);
    assert.equal(isBookReaderDirection('rtl'), true);
    assert.equal(isBookReaderDirection('ttb'), false);

    assert.deepEqual(BOOK_READER_MODES, ['single', 'spread', 'scroll']);
    assert.equal(isBookReaderMode('spread'), true);
    assert.equal(isBookReaderMode('grid'), false);

    assert.deepEqual(BOOK_READER_ZONES, ['left', 'center', 'right']);
    assert.equal(isBookReaderZone('center'), true);
    assert.equal(isBookReaderZone('top'), false);
  });

  it('freezes event, action, key, and attribute constants', () => {
    assert.equal(Object.isFrozen(BOOK_READER_EVENT), true);
    assert.equal(Object.isFrozen(BOOK_READER_ACTION), true);
    assert.equal(Object.isFrozen(BOOK_READER_KEY), true);
    assert.equal(Object.isFrozen(BOOK_READER_ATTR), true);
    assert.equal(BOOK_READER_EVENT.CLOSE, 'sbc-reader-close');
    assert.equal(BOOK_READER_ACTION.SCRUBBER, 'scrubber');
    assert.equal(BOOK_READER_KEY.ESCAPE, 'Escape');
    assert.equal(BOOK_READER_ATTR.STAGE, 'data-reader-stage');
  });
});
