import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createLazyPlaybackController, type LazyPlaybackBaseState, type LazyPlaybackEngineLike } from '../index.ts';

interface TestState extends LazyPlaybackBaseState {
  readonly positionSec: number;
}

const IDLE: TestState = { item: null, status: 'idle', upNextItem: null, positionSec: 0 };

describe('app-kit/player/lazyPlaybackController', () => {
  it('queues pending loads before engine hydration and replays them once ready', async () => {
    let createCalls = 0;
    let readyCalls = 0;
    const loadedCalls: string[] = [];

    const mkEngine = (): LazyPlaybackEngineLike<TestState> => {
      let state: TestState = { ...IDLE };
      return {
        getState: () => state,
        load: (item, options) => {
          loadedCalls.push(item.id);
          state = { item: { id: item.id, title: item.title ?? '' }, status: 'ready', upNextItem: options?.upNextItem ?? null, positionSec: 0 };
          return state;
        },
        play: () => ({ ...state, status: 'playing' }),
        pause: () => ({ ...state, status: 'paused' }),
        seek: (pos) => ({ ...state, positionSec: pos }),
        skipActiveSegment: () => state,
        stop: () => IDLE,
        startAdBreak: () => state,
        endAdBreak: () => state,
        setAudioTrack: () => state,
        setSubtitleTrack: () => state,
        setPlaybackRate: () => state,
        setSubtitleStyle: () => state,
        sendHeartbeat: () => state,
        complete: () => state,
      };
    };

    const ctrl = createLazyPlaybackController<LazyPlaybackEngineLike<TestState>, TestState>({
      idleState: IDLE,
      createEngine: async () => {
        createCalls += 1;
        return mkEngine();
      },
      onReady: () => { readyCalls += 1; },
    });

    assert.equal(ctrl.proxy.getState().status, 'idle');
    assert.equal(ctrl.proxy.play().status, 'idle');
    assert.equal(ctrl.proxy.pause().status, 'idle');
    assert.equal(ctrl.proxy.seek(5).status, 'idle');
    assert.equal(ctrl.proxy.skipActiveSegment().status, 'idle');
    assert.equal(ctrl.proxy.stop().status, 'idle');
    assert.equal(ctrl.proxy.setAudioTrack('en').status, 'idle');
    assert.equal(ctrl.proxy.setSubtitleTrack('en').status, 'idle');
    assert.equal(ctrl.proxy.setPlaybackRate(1.5).status, 'idle');
    assert.equal(ctrl.proxy.sendHeartbeat().status, 'idle');
    assert.equal(ctrl.proxy.complete().status, 'idle');

    ctrl.proxy.load({ id: 'm-1', title: 'Sintel' });
    assert.equal(ctrl.proxy.getState().status, 'loading');
    assert.equal(ctrl.proxy.getState().item?.id, 'm-1');

    const [e1, e2] = await Promise.all([ctrl.ensurePlaybackEngine(), ctrl.ensurePlaybackEngine()]);
    assert.equal(e1, e2);
    assert.equal(createCalls, 1);
    assert.equal(readyCalls, 1);
    assert.deepEqual(loadedCalls, ['m-1']);
    assert.equal(ctrl.proxy.getState().status, 'ready');
    assert.equal(ctrl.proxy.play().status, 'playing');
    assert.equal(ctrl.proxy.pause().status, 'paused');
    assert.equal(ctrl.proxy.seek(42).positionSec, 42);
    assert.equal(ctrl.proxy.skipActiveSegment().status, 'ready');
    assert.equal(ctrl.proxy.setAudioTrack('es').status, 'ready');
    assert.equal(ctrl.proxy.setSubtitleTrack('es').status, 'ready');
    assert.equal(ctrl.proxy.setPlaybackRate(2).status, 'ready');
    assert.equal(ctrl.proxy.sendHeartbeat().status, 'ready');
    assert.equal(ctrl.proxy.complete().status, 'ready');
    assert.equal(ctrl.proxy.stop().status, 'idle');

    await ctrl.resetForTarget();
    assert.equal(createCalls, 2);
  });
});
