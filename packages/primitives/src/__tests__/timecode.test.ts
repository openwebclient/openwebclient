import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatTimecode } from '../timecode.ts';

describe('primitives/timecode', () => {
  it('formats seconds as MM:SS and H:MM:SS cleanly', () => {
    assert.equal(formatTimecode(0), '00:00');
    assert.equal(formatTimecode(65), '01:05');
    assert.equal(formatTimecode(3661), '1:01:01');
    assert.equal(formatTimecode(-5), '00:00');
    assert.equal(formatTimecode(Number.NaN), '00:00');
  });
});
