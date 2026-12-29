import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildBifBuffer, parseBif } from '#media-parsers/bifParser';

describe('parseBif & buildBifBuffer', () => {
  it('round-trips binary BIF trickplay frames and rejects invalid headers', () => {
    const bin = buildBifBuffer([
      { timestampIndex: 0, data: new Uint8Array([0xff, 0xd8, 0x01]) },
      { timestampIndex: 10, data: new Uint8Array([0xff, 0xd8, 0x02]) },
    ]);
    const parsed = parseBif(bin);
    assert.equal(parsed.imageCount, 2);
    assert.equal(parsed.getFrameAt(12)?.data[2], 0x02);
    assert.throws(() => parseBif(new Uint8Array([1, 2, 3, 4])), /BIF/);
  });
});
