import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isSbcTagName, SBC_TAG_NAMES, SBC_TAGS } from '@openwebclient/ui-tokens/tags';

describe('@openwebclient/ui-tokens/tags', () => {
  it('freezes SBC_TAGS and SBC_TAG_NAMES with unique canonical sbc-* tag names', () => {
    assert.equal(Object.isFrozen(SBC_TAGS), true);
    assert.equal(Object.isFrozen(SBC_TAG_NAMES), true);

    const values = Object.values(SBC_TAGS);
    assert.equal(SBC_TAG_NAMES.length, values.length);
    assert.deepEqual(SBC_TAG_NAMES, values);
    assert.equal(new Set(SBC_TAG_NAMES).size, SBC_TAG_NAMES.length);

    for (const tag of SBC_TAG_NAMES) {
      assert.match(tag, /^sbc-[a-z0-9-]+$/);
      assert.equal(isSbcTagName(tag), true);
    }
  });

  it('rejects non-canonical tags and non-string values in isSbcTagName', () => {
    assert.equal(isSbcTagName(SBC_TAGS.SOURCE_LAUNCHER), true);
    assert.equal(isSbcTagName(SBC_TAGS.VIDEO_PLAYER), true);
    assert.equal(isSbcTagName('sbc-unknown-widget'), false);
    assert.equal(isSbcTagName('SBC-BADGE'), false);
    assert.equal(isSbcTagName('div'), false);
    assert.equal(isSbcTagName(''), false);
    assert.equal(isSbcTagName(null), false);
    assert.equal(isSbcTagName(undefined), false);
    assert.equal(isSbcTagName(42), false);
    assert.equal(isSbcTagName({}), false);
  });
});
