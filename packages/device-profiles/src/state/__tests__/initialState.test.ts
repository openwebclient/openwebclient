import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { initialDeviceInfoState } from '#device-profiles/state/initialState';

describe('state/initialState', () => {
  it('exposes frozen baseline defaults and safe no-op lifecycle callbacks', async () => {
    const ctx = initialDeviceInfoState.deviceContext;
    assert.equal(ctx.targetId, 'desktop-web');
    assert.equal(ctx.exitAppCallback().exited, false);
    assert.equal(ctx.keepScreenAwakeCallback()(), undefined);
    assert.equal(typeof ctx.lifecycle.isOnline(), 'boolean');
    ctx.onLoggedInCallback();
    ctx.onLoggedOutCallback();
    ctx.speakUsingTTS('hello');
    await ctx.loadDeviceScripts();
    assert.equal(Object.isFrozen(initialDeviceInfoState), true);
  });
});
