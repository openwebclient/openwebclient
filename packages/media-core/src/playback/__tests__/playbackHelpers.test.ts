import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createInitialPlaybackState } from '#src/playback/initialState';
import { computeSeekState, emitPlaybackEvent } from '#src/playback/playbackHelpers';

describe('playback/playbackHelpers', () => {
  it('computes clamped seek positions, skip segments, and up-next countdowns', () => {
    const base = {
      ...createInitialPlaybackState(),
      item: { id: 'ep-1', durationSec: 100, skipSegments: [{ label: 'Intro', startSec: 10, endSec: 40 }] },
      durationSec: 100,
      upNextItem: { id: 'ep-2' },
    };

    const inSkip = computeSeekState(base, 20);
    assert.equal(inSkip.positionSec, 20);
    assert.equal(inSkip.activeSkipSegment?.label, 'Intro');
    assert.equal(inSkip.upNextCountdownSec, 0);

    const nearEnd = computeSeekState(base, 94.2);
    assert.equal(nearEnd.upNextCountdownSec, 6);

    const live = computeSeekState({ ...base, isLive: true, durationSec: 1200 }, 42150);
    assert.equal(live.positionSec, 42150);
    assert.equal(live.upNextCountdownSec, 0);
  });

  it('forwards player:* events onto canonical playback:* namespace', () => {
    const bus = createEventBus();
    const seen: string[] = [];
    bus.on('player:play', () => seen.push('player:play'));
    bus.on('playback:play', () => seen.push('playback:play'));

    emitPlaybackEvent(bus, 'player:play', createInitialPlaybackState(), { custom: true });
    assert.deepEqual(seen, ['player:play', 'playback:play']);
  });
});
