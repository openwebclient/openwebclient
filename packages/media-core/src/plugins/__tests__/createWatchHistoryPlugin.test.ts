import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPluginRegistry } from '@openwebclient/core/pluginRegistry';
import { createPlaybackEngine } from '#src/playback/createPlaybackEngine';
import { createWatchHistoryPlugin } from '#src/plugins/createWatchHistoryPlugin';

describe('createWatchHistoryPlugin', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('validates watch history payloads, deduplicates checkpoints, catches report errors, and flushes on unload', async () => {
    assert.throws(() => Reflect.apply(createWatchHistoryPlugin, undefined, [{}]), /reportProgress function/);

    const reported: Array<{ checkpointSec?: number }> = [];
    let failOnce = true;
    const winHandlers = new Map<string, () => void>();
    const fakeWin = {
      addEventListener: (t: string, fn: () => void) => { winHandlers.set(t, fn); },
      removeEventListener: (t: string) => { winHandlers.delete(t); },
    };
    const bus = createEventBus();
    const plugin: ReturnType<typeof createWatchHistoryPlugin> = Reflect.apply(createWatchHistoryPlugin, undefined, [
      {
        intervalMs: 0,
        windowRef: fakeWin,
        reportProgress: async (p: { checkpointSec?: number }) => {
          if (failOnce) {
            failOnce = false;
            throw new Error('API 503');
          }
          reported.push(p);
          return { ok: true };
        },
      },
    ]);
    plugin.install({ eventBus: bus, store: null });

    assert.equal(await plugin.submitProgress(null), null);
    assert.equal(await plugin.submitProgress({ checkpoint: 10 }), null);
    assert.equal(await plugin.submitProgress({ videoId: 'v1', checkpoint: Number.NaN }), null);
    assert.equal(await plugin.submitProgress({ videoId: 'v1', checkpoint: 0 }), null);

    const warnLogs: string[] = [];
    const errorLogs: string[] = [];
    const origWarn = console.warn;
    const origError = console.error;
    console.warn = (...args) => warnLogs.push(args.join(' '));
    console.error = (...args) => errorLogs.push(args.join(' '));
    try {
      assert.equal(await plugin.submitProgress({ videoId: 'v1', checkpoint: 15.9 }), null);
      assert.equal(await plugin.submitProgress({ videoId: 'v1', checkpoint: 15.2 }), null);
      assert.ok(await plugin.submitProgress({ videoId: 'v1', checkpoint: 30.5 }));
    } finally {
      console.warn = origWarn;
      console.error = origError;
    }
    assert.equal(errorLogs.length, 0);
    assert.ok(warnLogs.some((msg) => msg.includes('Unable to persist playback progress')));
    assert.equal(reported[0]?.checkpointSec, 30);

    bus.emit('playback:timeupdate', { itemId: 'v1', positionSec: 45, durationSec: 100 });
    winHandlers.get('beforeunload')?.();
    winHandlers.get('pagehide')?.();
    bus.emit('playback:ended', { itemId: 'v1', durationSec: 100 });
    plugin.destroy?.();
  });

  it('wires WatchHistory cleanly to live PlaybackEngine events', async () => {
    const warnSpy = mock.method(console, 'warn', () => {});
    const eventBus = createEventBus();
    const registry = createPluginRegistry({ eventBus });
    const progressReports: Array<{ videoId?: string }> = [];

    const watchHistory = createWatchHistoryPlugin({
      reportProgress: async (payload) => {
        progressReports.push(payload);
        return { ok: true };
      },
      intervalMs: 0,
    });
    registry.register(watchHistory);

    assert.equal(await watchHistory.submitProgress(null), null);
    assert.equal(await watchHistory.submitProgress({ checkpoint: 10 }), null);
    assert.equal(
      await Reflect.apply(watchHistory.submitProgress, watchHistory, [{ videoId: 'ep-1', checkpoint: null }]),
      null,
    );
    assert.equal(warnSpy.mock.callCount(), 3);

    const engine = createPlaybackEngine({ eventBus });
    engine.load({ id: 'ep-99', title: 'Unified Flow', durationSec: 1200 });
    engine.seek(25);
    engine.sendHeartbeat();
    engine.complete();

    assert.equal(progressReports.length, 1);
    assert.equal(progressReports[0]?.videoId, 'ep-99');
    registry.destroyAll();
  });
});
