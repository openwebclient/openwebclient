import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDeviceContext, createEventBus, createPlaybackEngine } from '#src/index.js';
import { dispatchWorkbenchPlayerAction, mergeWorkbenchPlayerState } from '../playerCommands.ts';

describe('workbench/playerCommands', () => {
  it('preserves live playhead and adaptive tracks when streamLoaded=true and dispatches player commands', async () => {
    const eventBus = createEventBus();
    const player = createPlaybackEngine({
      deviceContext: createDeviceContext({ targetId: 'desktop-web' }),
      eventBus,
    });
    player.load({ id: 'item-1', title: 'Sintel', durationSec: 888 });

    const merged = mergeWorkbenchPlayerState(
      player.getState(),
      { positionSec: 42, durationSec: 500, audioTracks: ['en-US'], subtitleTracks: ['off', 'en-US'] },
      true,
    );
    assert.equal(merged.positionSec, 42);
    assert.equal(merged.durationSec, 500);
    assert.deepEqual(merged.audioTracks, ['en-US']);

    let started = 0;
    await dispatchWorkbenchPlayerAction(player, { command: 'toggle-play' }, () => false, async () => {
      started += 1;
    });
    assert.equal(started, 1);

    await dispatchWorkbenchPlayerAction(player, { command: 'seek-forward' }, () => true, async () => {});
    assert.equal(player.getState().positionSec, 10);

    await dispatchWorkbenchPlayerAction(player, { command: 'set-rate', rate: 1.5 }, () => true, async () => {});
    assert.equal(player.getState().playbackRate, 1.5);
  });
});
