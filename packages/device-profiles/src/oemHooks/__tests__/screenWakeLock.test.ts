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
});
