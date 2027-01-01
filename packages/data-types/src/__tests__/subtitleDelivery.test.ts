import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { IMAGE_SUBTITLE_CODECS, isImageSubtitleCodec } from '../subtitleDelivery.ts';

describe('data-types/subtitleDelivery', () => {
  it('detects all canonical bitmap/image subtitle codecs', () => {
    const expected = [
      'pgssub',
      'dvdsub',
      'dvbsub',
      'hdmv_pgs_subtitle',
      'dvd_subtitle',
      'xsub',
    ];
    assert.equal(IMAGE_SUBTITLE_CODECS.size, expected.length);
    for (const codec of expected) {
      assert.equal(IMAGE_SUBTITLE_CODECS.has(codec), true);
      assert.equal(isImageSubtitleCodec(codec), true);
    }
  });

  it('matches image subtitle codecs case-insensitively and trims whitespace', () => {
    assert.equal(isImageSubtitleCodec('PGSSUB'), true);
    assert.equal(isImageSubtitleCodec('DvdSub'), true);
    assert.equal(isImageSubtitleCodec('  HDMV_PGS_SUBTITLE  '), true);
  });

  it('returns false for text subtitle codecs and empty or nullish inputs', () => {
    for (const textCodec of ['vtt', 'srt', 'ass', 'ssa', 'ttml']) {
      assert.equal(isImageSubtitleCodec(textCodec), false);
    }
    assert.equal(isImageSubtitleCodec(null), false);
    assert.equal(isImageSubtitleCodec(undefined), false);
    assert.equal(isImageSubtitleCodec(''), false);
    assert.equal(isImageSubtitleCodec('   '), false);
  });
});
