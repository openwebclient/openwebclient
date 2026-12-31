import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createScreenWakeLockController } from '#device-profiles/oemHooks/screenWakeLock';

describe('createScreenWakeLockController', () => {
  it('acquires and releases W3C Screen Wake Lock and Tizen appcommon screensaver guards', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('platform:wakelock-acquired', () => events.push('acquired'));
    bus.on('platform:wakelock-released', () => events.push('released'));

    let released = false;
    const wl = createScreenWakeLockController({
      eventBus: bus,
      documentTarget: { addEventListener() {}, removeEventListener() {} },
      wakeLockApi: {
        request: async () => ({
          release: async () => { released = true; },
          addEventListener() {},
        }),
      },
    });
    assert.equal(await wl.acquire(), true);
    assert.equal(wl.isActive(), true);
    await wl.destroy();
    assert.equal(released, true);
    assert.equal(wl.isActive(), false);

    const tizenStates: number[] = [];
    const tizenWl = createScreenWakeLockController({
      eventBus: bus,
      documentTarget: null,
      wakeLockApi: null,
      tizenAppCommon: { setScreenSaver: (s) => tizenStates.push(s) },
    });
    assert.equal(await tizenWl.acquire(), true);
    await tizenWl.release();
    assert.deepEqual(tizenStates, [0, 1]);
    assert.deepEqual(events, ['acquired', 'released', 'acquired', 'released']);
  });

  it('falls back from failing Tizen appcommon to W3C Wake Lock and re-acquires on visibilitychange', async () => {
    const docListeners = new Map<string, () => void>();
    const sentinelListeners = new Map<string, () => void>();
    let requestCount = 0;
    const doc = {
      hidden: false,
      visibilityState: 'visible',
      addEventListener: (t: string, fn: () => void) => { docListeners.set(t, fn); },
      removeEventListener: (t: string) => { docListeners.delete(t); },
    };

    const wl = createScreenWakeLockController({
      documentTarget: doc,
      tizenAppCommon: {
        setScreenSaver: () => { throw new Error('Tizen appcommon error'); },
      },
      wakeLockApi: {
        request: async () => {
          requestCount += 1;
          return {
            release: async () => {},
            addEventListener: (t, fn) => { sentinelListeners.set(t, fn); },
          };
        },
      },
    });

    assert.equal(await wl.acquire(), true);
    assert.equal(requestCount, 1);

    // Simulate OS releasing wake lock when backgrounded, then returning to foreground
    sentinelListeners.get('release')?.();
    assert.equal(wl.isActive(), false);
    docListeners.get('visibilitychange')?.();
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(requestCount, 2);
    assert.equal(wl.isActive(), true);
    await wl.destroy();
  });

  it('returns false cleanly when W3C Wake Lock rejects or no backend is available', async () => {
    const rejecting = createScreenWakeLockController({
      documentTarget: null,
      wakeLockApi: { request: async () => { throw new Error('NotAllowedError'); } },
    });
    assert.equal(await rejecting.acquire(), false);
    assert.equal(rejecting.isActive(), false);

    const unavailable = createScreenWakeLockController({
      documentTarget: null,
      wakeLockApi: null,
      tizenAppCommon: null,
    });
    assert.equal(await unavailable.acquire(), false);
  });
});
