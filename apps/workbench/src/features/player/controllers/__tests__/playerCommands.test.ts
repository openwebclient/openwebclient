import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/app-kit/player';
import { createDeviceContext } from '@openwebclient/platform';
import { createEventBus } from '@openwebclient/core';
import { createPlaybackEngine } from '@openwebclient/media-core';
import { dispatchWorkbenchPlayerAction, mergeWorkbenchPlayerState } from '../playerCommands.ts';
import type { WorkbenchSampleItem } from '../../../catalog/data/sampleItems.ts';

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
      {
        positionSec: 42, durationSec: 500, audioTracks: ['en-US'], subtitleTracks: ['off', 'en-US'],
        status: 'paused', loadingState: 'loading', autoplayBlocked: true,
      },
      true,
    );
    assert.equal(merged.positionSec, 42);
    assert.equal(merged.durationSec, 500);
    assert.deepEqual(merged.audioTracks, ['en-US']);
    assert.equal(merged.status, 'paused');
    assert.equal(merged.loadingState, 'loading');
    assert.equal(merged.autoplayBlocked, true);

    let started = 0;
    await dispatchWorkbenchPlayerAction(player, { command: PLAYER_COMMAND.TOGGLE_PLAY }, () => false, async () => {
      started += 1;
    });
    assert.equal(started, 1);

    await dispatchWorkbenchPlayerAction(player, { command: PLAYER_COMMAND.SEEK_FORWARD }, () => true, async () => {});
    assert.equal(player.getState().positionSec, 10);

    await dispatchWorkbenchPlayerAction(player, { command: PLAYER_COMMAND.SET_RATE, rate: 1.5 }, () => true, async () => {});
    assert.equal(player.getState().playbackRate, 1.5);
  });

  it('routes download and play-next commands to workbench callbacks with truthful fallbacks', async () => {
    const eventBus = createEventBus();
    const player = createPlaybackEngine({
      deviceContext: createDeviceContext({ targetId: 'desktop-web' }),
      eventBus,
    });
    const item: WorkbenchSampleItem = {
      id: 'item-1', title: 'Sintel', kind: 'MOVIE', category: 'scifi', rating: 'PG', year: 2026,
      durationSec: 888, durationLabel: '15m', streamUrl: 'https://cdn.example.com/1.mpd', streamFormat: 'dash',
      synopsis: 'Test item',
    };
    const nextItem: WorkbenchSampleItem = { ...item, id: 'item-2', title: 'Next Item' };
    player.load(item, { upNextItem: nextItem });

    const downloaded: string[] = [];
    const playedNext: string[] = [];
    await dispatchWorkbenchPlayerAction(player, { command: PLAYER_COMMAND.DOWNLOAD }, () => true, async () => {}, {
      resolveItem: (id) => (id === item.id ? item : null),
      download: (target) => { downloaded.push(target.id); },
    });
    assert.deepEqual(downloaded, ['item-1']);

    await dispatchWorkbenchPlayerAction(player, { command: PLAYER_COMMAND.PLAY_NEXT }, () => true, async () => {}, {
      playNext: (target) => { playedNext.push(target.id); },
    });
    assert.deepEqual(playedNext, ['item-2']);

    const messages: string[] = [];
    await dispatchWorkbenchPlayerAction(player, { command: PLAYER_COMMAND.DOWNLOAD }, () => true, async () => {}, {
      resolveItem: () => null,
      notify: (msg) => messages.push(msg),
    });
    await dispatchWorkbenchPlayerAction(player, { command: PLAYER_COMMAND.DOWNLOAD }, () => true, async () => {}, {
      resolveItem: () => item,
      notify: (msg) => messages.push(msg),
    });
    const noNextPlayer = createPlaybackEngine({ deviceContext: createDeviceContext({ targetId: 'desktop-web' }), eventBus });
    noNextPlayer.load(item);
    await dispatchWorkbenchPlayerAction(noNextPlayer, { command: PLAYER_COMMAND.PLAY_NEXT }, () => true, async () => {}, {
      notify: (msg) => messages.push(msg),
    });
    await dispatchWorkbenchPlayerAction(player, { command: PLAYER_COMMAND.PLAY_NEXT }, () => true, async () => {}, {
      notify: (msg) => messages.push(msg),
    });
    assert.deepEqual(messages, [
      'No active title to download.',
      'Offline downloads are not supported in this host.',
      'No next item is queued.',
      'Play Next is not supported in this host.',
    ]);
  });
});
