import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BIF_MAGIC, buildBifBuffer, parseBif } from '#media-parsers/bifParser';

describe('parseBif & buildBifBuffer', () => {
  it('round-trips binary BIF trickplay frames across Uint8Array, ArrayBuffer, and DataView', () => {
    const bin = buildBifBuffer([
      { timestampIndex: 0, data: new Uint8Array([0xff, 0xd8, 0x01]) },
      { timestampIndex: 10, data: new Uint8Array([0xff, 0xd8, 0x02]) },
    ]);
    const parsed = parseBif(bin);
    assert.equal(parsed.imageCount, 2);
    assert.equal(parsed.timestampMultiplierMs, 1000);
    assert.equal(parsed.getFrameAt(-5)?.index, 0);
    assert.equal(parsed.getFrameAt(12)?.data[2], 0x02);

    const ab = new ArrayBuffer(bin.byteLength);
    new Uint8Array(ab).set(bin);
    const fromBuffer = parseBif(ab);
    assert.equal(fromBuffer.frames.length, 2);

    const view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    assert.equal(parseBif(view).getFrameAt(10)?.index, 1);
  });

  it('defaults zero timestampMultiplierMs to 1000ms and returns null for empty BIFs', () => {
    const empty = buildBifBuffer([], { timestampMultiplierMs: 0 });
    const parsed = parseBif(empty);
    assert.equal(parsed.imageCount, 0);
    assert.equal(parsed.timestampMultiplierMs, 1000);
    assert.equal(parsed.getFrameAt(5), null);
  });

  it('rejects malformed BIF binaries (bad magic, truncated index, missing EOF sentinel, bad bounds)', () => {
    assert.throws(() => parseBif(new Uint8Array([1, 2, 3, 4])), /too small/);

    const badMagic = buildBifBuffer([{ data: new Uint8Array([1]) }]);
    badMagic[0] = 0x00;
    assert.throws(() => parseBif(badMagic), /magic header mismatch/);

    const truncatedIndex = new Uint8Array(72);
    truncatedIndex.set(BIF_MAGIC, 0);
    new DataView(truncatedIndex.buffer).setUint32(12, 5, true);
    assert.throws(() => parseBif(truncatedIndex), /truncated index table/);

    const missingEof = buildBifBuffer([{ data: new Uint8Array([1, 2]) }]);
    new DataView(missingEof.buffer).setUint32(64 + 8, 0x12345678, true);
    assert.throws(() => parseBif(missingEof), /missing EOF sentinel/);

    const badBounds = buildBifBuffer([{ data: new Uint8Array([1, 2]) }]);
    new DataView(badBounds.buffer).setUint32(64 + 8 + 4, 99999, true);
    assert.throws(() => parseBif(badBounds), /frame bounds/);
  });
});
