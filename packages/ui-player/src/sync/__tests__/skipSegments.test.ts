import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  classifySkipSegment,
  findActiveSkipSegment,
  formatSkipNoun,
  formatSkipPrompt,
  normalizeSkipSegments,
  skipSegmentKey,
} from '@openwebclient/ui-player/sync/skipSegments';

describe('skipSegments', () => {
  it('classifies intro, recap, outro/credits, and generic prompts', () => {
    assert.equal(classifySkipSegment({ label: 'Intro', startSec: 0, endSec: 10 }), 'intro');
    assert.equal(classifySkipSegment({ label: 'Opening', startSec: 0, endSec: 10 }), 'intro');
    assert.equal(classifySkipSegment({ label: 'Recap', startSec: 0, endSec: 10 }), 'recap');
    assert.equal(classifySkipSegment({ label: 'Previously On', startSec: 0, endSec: 10 }), 'recap');
    assert.equal(classifySkipSegment({ label: 'Outro', startSec: 0, endSec: 10 }), 'outro');
    assert.equal(classifySkipSegment({ label: 'End Credits', startSec: 0, endSec: 10 }), 'outro');
    assert.equal(classifySkipSegment({ label: 'Sponsor', startSec: 0, endSec: 10 }), 'segment');

    assert.equal(formatSkipPrompt({ label: 'Intro', startSec: 0, endSec: 10 }), 'Skip Intro');
    assert.equal(formatSkipPrompt({ label: 'Skip Recap', startSec: 0, endSec: 10 }), 'Skip Recap');
    assert.equal(formatSkipPrompt({ label: '  ', startSec: 0, endSec: 10 }), 'Skip Segment');
    assert.equal(formatSkipNoun({ label: 'Skip Outro', startSec: 0, endSec: 10 }), 'Outro');
    assert.equal(formatSkipPrompt(null), '');
    assert.equal(formatSkipNoun(null), 'segment');
  });

  it('drops malformed, zero-length, negative, and reversed ranges and sorts overlaps deterministically', () => {
    const raw: unknown[] = [
      { label: 'Zero', startSec: 5, endSec: 5 },
      { label: 'Reversed', startSec: 20, endSec: 10 },
      { label: 'Negative', startSec: -2, endSec: 10 },
      { label: 'NaN', startSec: Number.NaN, endSec: 10 },
      { label: 'Infinity', startSec: 0, endSec: Number.POSITIVE_INFINITY },
      null,
      'bad',
      { label: 'Later', startSec: 30, endSec: 40 },
      { label: 'Outer', startSec: 10, endSec: 25 },
      { label: 'Inner', startSec: 10, endSec: 15 },
      { label: '  Recap  ', startSec: 0, endSec: 8 },
    ];
    const normalized = normalizeSkipSegments(raw);
    assert.deepEqual(normalized, [
      { label: 'Recap', startSec: 0, endSec: 8 },
      { label: 'Outer', startSec: 10, endSec: 25 },
      { label: 'Inner', startSec: 10, endSec: 15 },
      { label: 'Later', startSec: 30, endSec: 40 },
    ]);
    assert.deepEqual(normalizeSkipSegments('not-an-array'), []);
  });

  it('resolves active segments at exact boundaries with deterministic overlap precedence', () => {
    const segments = normalizeSkipSegments([
      { label: 'Intro', startSec: 10, endSec: 20 },
      { label: 'Recap', startSec: 10, endSec: 15 },
      { label: 'Outro', startSec: 100, endSec: 120 },
    ]);
    assert.equal(findActiveSkipSegment(segments, 9.99), null);
    assert.equal(findActiveSkipSegment(segments, 10)?.label, 'Intro');
    assert.equal(findActiveSkipSegment(segments, 19.99)?.label, 'Intro');
    assert.equal(findActiveSkipSegment(segments, 20), null);
    assert.equal(findActiveSkipSegment(segments, 100)?.label, 'Outro');
    assert.equal(findActiveSkipSegment(segments, 120), null);
    assert.equal(findActiveSkipSegment(segments, Number.NaN), null);
    assert.equal(skipSegmentKey(segments[0]!), 'Intro:10:20');
  });
});
