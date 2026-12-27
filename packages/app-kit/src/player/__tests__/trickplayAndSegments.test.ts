import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  evaluateMediaSegmentSkip,
  normalizeMediaSegments,
  resolveTrickplayTile,
} from '../trickplayAndSegments.ts';

describe('app-kit/player/trickplayAndSegments', () => {
  it('computes trickplay sprite coordinates and normalizes media segments cleanly', () => {
    const tile = resolveTrickplayTile(
      {
        serverUrl: 'https://cdn.example.com/',
        itemId: 'item 1',
        width: 160,
        height: 90,
        tileWidth: 5,
        tileHeight: 5,
        thumbnailCount: 50,
        intervalMs: 1000,
        mediaSourceId: 'ms-1',
      },
      26.4,
    );
    assert.equal(tile.sheetIndex, 1);
    assert.equal(tile.tileIndex, 1);
    assert.equal(tile.backgroundPosition, '-160px -0px');
    assert.ok(tile.spriteUrl.includes('/Videos/item%201/Trickplay/160/1.jpg?mediaSourceId=ms-1'));

    const segments = normalizeMediaSegments([
      { Id: 'outro', Type: 'Outro', StartTicks: 100e7, EndTicks: 120e7 },
      { Id: 'bad', Type: 'Intro', StartTicks: 20e7, EndTicks: 10e7 },
      { Id: 'intro', Type: 'Intro', StartTicks: 5e7, EndTicks: 25e7 },
      { Type: 'Custom', StartTicks: 30e7, EndTicks: 40e7 },
    ]);
    assert.deepEqual(segments.map((s) => s.id), ['intro', 'seg-3', 'outro']);
    assert.equal(segments[1]?.type, 'Unknown');

    const skip = evaluateMediaSegmentSkip(segments, 10, { autoSkipIntro: true });
    assert.equal(skip.shouldAutoSkip, true);
    assert.equal(skip.targetSeekSec, 25);
    assert.equal(skip.buttonLabel, 'Skip Intro');

    const alreadySkipped = evaluateMediaSegmentSkip(segments, 10, { autoSkipIntro: true }, new Set(['intro']));
    assert.equal(alreadySkipped.shouldAutoSkip, false);
    assert.equal(evaluateMediaSegmentSkip(segments, 2).activeSegment, null);
  });
});
