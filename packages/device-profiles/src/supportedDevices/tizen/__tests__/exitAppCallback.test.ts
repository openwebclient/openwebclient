import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTizenExitAppCallback } from '#device-profiles/supportedDevices/tizen/exitAppCallback';

describe('createTizenExitAppCallback', () => {
  it('invokes tizen.application.getCurrentApplication().exit() and degrades cleanly when unavailable or throwing', () => {
    let exitedCount = 0;
    const okExit = createTizenExitAppCallback({
      tizen: { application: { getCurrentApplication: () => ({ exit: () => { exitedCount += 1; } }) } },
    });
    assert.equal(okExit().exited, true);
    assert.equal(exitedCount, 1);

    const missingExit = createTizenExitAppCallback({});
    assert.equal(missingExit().exited, false);

    const throwingExit = createTizenExitAppCallback({
      tizen: { application: { getCurrentApplication: () => { throw new Error('boom'); } } },
    });
    assert.equal(throwingExit().exited, false);
  });
});
