import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PUBLIC_SHAKA_DEMO_STREAMS, SAMPLE_ASS_SUBTITLE_TRACK } from '#src/demoStreams';

describe('demoStreams', () => {
  it('exposes frozen Shaka demo streams and sample ASS typesetting track', () => {
    assert.ok(PUBLIC_SHAKA_DEMO_STREAMS.length >= 2);
    assert.equal(Object.isFrozen(PUBLIC_SHAKA_DEMO_STREAMS), true);
    assert.match(SAMPLE_ASS_SUBTITLE_TRACK, /\\an8/);
  });
});
