import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createGamepadPoller } from '#src/input/gamepadPoller';

describe('createGamepadPoller', () => {
  it('prunes disconnected gamepad state and supports manual reset', () => {
    const poller = createGamepadPoller({ deadzone: 0.6 });
    const pad0 = { index: 0, connected: true, buttons: [{ pressed: true }], axes: [0, 0] };
    const pad2 = { index: 2, connected: true, buttons: [{ pressed: true }], axes: [0, 0] };

    assert.equal(poller.poll([pad0, null, pad2], 100).length, 2);
    assert.deepEqual(poller.getTrackedIndices(), [0, 2]);

    assert.equal(poller.poll([pad0, null, { ...pad2, connected: false }], 120).length, 0);
    assert.deepEqual(poller.getTrackedIndices(), [0]);

    const reconnected = poller.poll([pad0, null, pad2], 140);
    assert.equal(reconnected.length, 1);
    assert.equal(reconnected[0]?.gamepadIndex, 2);

    poller.reset();
    assert.deepEqual(poller.getTrackedIndices(), []);
  });
});
