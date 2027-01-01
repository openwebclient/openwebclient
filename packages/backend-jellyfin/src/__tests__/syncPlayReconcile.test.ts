import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import {
  JELLYFIN_SYNCPLAY_EVENT,
  JELLYFIN_SYNCPLAY_EVENTS,
  bindSyncPlaySocket,
  createSyncPlayReconciler,
  isJellyfinSyncPlayEvent,
  type SyncPlayReconcilePlan,
} from '#jellyfin/syncPlayReconcile';

describe('syncPlayReconcile', () => {
  it('should track room state, reconcile socket events, and recover deterministically on reconnect', async () => {
    const nowMs = Date.parse('2026-06-01T12:00:05.000Z');
    const reconciler = createSyncPlayReconciler({
      groupId: 'g-movie',
      config: { driftThresholdMs: 300, hardSeekThresholdMs: 1500 },
      nowFn: () => nowMs,
    });

    const playPlan = reconciler.handleSocketMessage(
      'SyncPlayCommand',
      {
        GroupId: 'g-movie',
        PlaylistItemId: 'ep-1',
        Command: 'Unpause',
        PositionTicks: 100_000_000, // 10s at 12:00:00 -> 15s at 12:00:05
        When: '2026-06-01T12:00:00.000Z',
      },
      { localPositionSec: 14.4, localPaused: true, nowMs },
    );
    assert.equal(playPlan?.action, 'playback-rate');
    assert.equal(playPlan?.shouldPlay, true);
    assert.equal(reconciler.getRoomState().state, 'Playing');

    // Simulate reconnect recovery from /SyncPlay/List where room moved to 40s + 5s elapsed = 45s
    const recovery = await reconciler.recoverOnReconnect({
      listGroups: async () => [
        {
          GroupId: 'g-movie',
          GroupName: 'Anime Night',
          State: 'Playing',
          PlaylistItemId: 'ep-2',
          PositionTicks: 400_000_000,
          LastUpdatedAt: '2026-06-01T12:00:00.000Z',
          Participants: ['alice', 'bob'],
        },
      ],
      getClock: () => ({ localPositionSec: 15, localPaused: false, nowMs }),
    });
    assert.equal(recovery?.action, 'seek');
    assert.equal(recovery?.seekToSec, 45);
    assert.equal(reconciler.getRoomState().playlistItemId, 'ep-2');
    assert.deepEqual(reconciler.getRoomState().participants, ['alice', 'bob']);

    reconciler.reset();
    assert.equal(reconciler.getRoomState().state, 'Idle');
  });

  it('should bind to EventBus and auto-recover SyncPlay state on reconnect socket-open', async () => {
    const bus = createEventBus();
    const plans: SyncPlayReconcilePlan[] = [];
    const nowMs = Date.parse('2026-06-01T12:00:01.000Z');

    const binding = bindSyncPlaySocket({
      eventBus: bus,
      groupId: 'g-1',
      listGroups: async () => [
        {
          GroupId: 'g-1',
          State: 'Paused',
          PositionTicks: 250_000_000,
          LastUpdatedAt: '2026-06-01T12:00:00.000Z',
        },
      ],
      getClock: () => ({ localPositionSec: 20, localPaused: false, nowMs }),
      onPlan: (p) => plans.push(p),
    });

    assert.equal(Object.isFrozen(JELLYFIN_SYNCPLAY_EVENT), true);
    assert.equal(Object.isFrozen(JELLYFIN_SYNCPLAY_EVENTS), true);
    assert.equal(isJellyfinSyncPlayEvent(JELLYFIN_SYNCPLAY_EVENT.SYNCPLAY), true);
    assert.equal(isJellyfinSyncPlayEvent('jellyfin:unknown'), false);

    // Initial open (isReconnect: false) does not trigger recovery
    bus.emit(JELLYFIN_SYNCPLAY_EVENT.SOCKET_OPEN, { url: 'wss://jf.example.invalid/socket', isReconnect: false });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(plans.length, 0);

    // Reconnect open (isReconnect: true) triggers deterministic room state sync
    bus.emit(JELLYFIN_SYNCPLAY_EVENT.SOCKET_OPEN, { url: 'wss://jf.example.invalid/socket', isReconnect: true });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(plans.length, 1);
    assert.equal(plans[0]?.targetState, 'Paused');
    assert.equal(plans[0]?.seekToSec, 25);

    binding.dispose();
  });
});
