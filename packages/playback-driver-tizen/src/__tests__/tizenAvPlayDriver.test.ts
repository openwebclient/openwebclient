import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createTizenAvPlayDriver } from '#playback-driver-tizen/tizenAvPlayDriver';
import type { TizenAvPlayApiLike, TizenAvPlayListener } from '#playback-driver-tizen/types';

describe('createTizenAvPlayDriver', () => {
  it('rejects load when AVPlay API is unavailable on the host', async () => {
    const driver = createTizenAvPlayDriver({ avplay: null });
    assert.equal(driver.available, false);
    await assert.rejects(() => driver.load('https://cdn.example/s.m3u8'), /not available/i);
    driver.stop();
    driver.destroy();
  });

  it('configures DRM, emits EventBus callbacks, handles reload, and tears down cleanly', async () => {
    const bus = createEventBus();
    const events: Array<[string, unknown?]> = [];
    bus.on('avplay:buffering', (d) =>
      events.push(['buf', d && typeof d === 'object' ? Reflect.get(d, 'buffering') : undefined]),
    );
    bus.on('avplay:buffering-progress', (d) =>
      events.push(['prog', d && typeof d === 'object' ? Reflect.get(d, 'percent') : undefined]),
    );
    bus.on('avplay:timeupdate', (d) =>
      events.push(['time', d && typeof d === 'object' ? Reflect.get(d, 'currentTimeSec') : undefined]),
    );
    bus.on('avplay:ended', () => events.push(['ended']));
    bus.on('avplay:error', (d) =>
      events.push(['err', d && typeof d === 'object' ? Reflect.get(d, 'code') : undefined]),
    );

    let listener: TizenAvPlayListener | null = null;
    const getListener = (): TizenAvPlayListener | null => listener;
    const calls: unknown[][] = [];
    const mockAvPlay: TizenAvPlayApiLike = {
      open: (u: string) => { calls.push(['open', u]); },
      setDisplayRect: (...args: number[]) => { calls.push(['rect', ...args]); },
      setDrm: (t: string, op: string, p: string) => { calls.push(['drm', t, op, JSON.parse(p)]); },
      setListener: (l: TizenAvPlayListener) => { listener = l; },
      prepareAsync: (ok: () => void) => { ok(); },
      play: () => { calls.push(['play']); },
      pause: () => { calls.push(['pause']); },
      seekTo: (ms: number) => { calls.push(['seek', ms]); },
      stop: () => { calls.push(['stop']); },
      close: () => { calls.push(['close']); },
    };

    const driver = createTizenAvPlayDriver({ avplay: mockAvPlay, eventBus: bus });
    assert.equal(driver.available, true);
    await driver.load('https://cdn.example/video.mpd', {
      type: 'PLAYREADY',
      licenseServer: 'https://drm.example/pr',
      customData: 'tok=1',
    });

    const activeListener = getListener();
    assert.ok(activeListener);
    activeListener.onbufferingstart?.();
    activeListener.onbufferingprogress?.(50);
    activeListener.onbufferingcomplete?.();
    activeListener.oncurrentplaytime?.(12500);
    activeListener.onstreamcompleted?.();
    activeListener.onerror?.('PLAYER_ERROR_CONNECTION_FAILED');

    assert.equal(driver.getCurrentTimeSec(), 12.5);
    driver.play();
    driver.pause();
    driver.seekToSec(30);
    assert.equal(driver.getCurrentTimeSec(), 30);

    await driver.load('https://cdn.example/video2.mpd');
    driver.stop();
    driver.destroy();

    assert.ok(
      calls.some(
        (c) =>
          c[0] === 'drm' &&
          c[1] === 'PLAYREADY' &&
          Boolean(c[3] && typeof c[3] === 'object' && Reflect.get(c[3], 'CustomData') === 'tok=1'),
      ),
    );
    assert.ok(events.some((e) => e[0] === 'prog' && e[1] === 50));
    assert.ok(events.some((e) => e[0] === 'err' && e[1] === 'PLAYER_ERROR_CONNECTION_FAILED'));
  });

  it('wires lifecycleGuard so live streams fast-fail dead sockets and re-anchor to live edge on wake', async () => {
    const bus = createEventBus();
    const calls: unknown[][] = [];
    const wakeEvents: string[] = [];
    bus.on('avplay:live-reanchored', () => wakeEvents.push('reanchored'));
    bus.on('avplay:wake-failed', () => wakeEvents.push('wake-failed'));

    let guardStarted = 0;
    let guardStopped = 0;
    const mockAvPlay: TizenAvPlayApiLike = {
      open: (u: string) => { calls.push(['open', u]); },
      setListener: () => {},
      prepareAsync: (ok: () => void) => { ok(); },
      play: () => { calls.push(['play']); },
      pause: () => {},
      seekTo: () => {},
      stop: () => { calls.push(['stop']); },
      close: () => { calls.push(['close']); },
      suspend: () => { calls.push(['suspend']); },
      restore: (u?: string, ms?: number) => { calls.push(['restore', u, ms]); },
    };

    const driver = createTizenAvPlayDriver({
      avplay: mockAvPlay,
      eventBus: bus,
      isLive: true,
      wakeTimeoutMs: 50,
      onLiveWakeReanchor: (u) => `${u}?live=1`,
      lifecycleGuard: {
        isSuspended: () => false,
        start: () => { guardStarted += 1; return () => {}; },
        stop: () => { guardStopped += 1; },
      },
    });

    assert.equal(guardStarted, 1);
    await driver.load('https://cdn.example/live.m3u8');
    bus.emit('platform:suspend', { reason: 'visibility-hidden' });
    bus.emit('platform:resume', { reason: 'visibility-visible' });
    await new Promise((r) => setTimeout(r, 10));

    assert.ok(!calls.some((c) => c[0] === 'restore'));
    assert.ok(calls.some((c) => c[0] === 'open' && c[1] === 'https://cdn.example/live.m3u8?live=1'));
    assert.deepEqual(wakeEvents, ['reanchored']);

    driver.destroy();
    assert.equal(guardStopped, 1);
  });

  it('fast-fails dead socket when live wake prepareAsync times out', async () => {
    const bus = createEventBus();
    const wakeEvents: string[] = [];
    bus.on('avplay:wake-failed', () => wakeEvents.push('wake-failed'));

    let loadCount = 0;
    const mockAvPlay: TizenAvPlayApiLike = {
      open: () => {},
      setListener: () => {},
      prepareAsync: (ok: () => void) => {
        loadCount += 1;
        if (loadCount === 1) ok();
        // Second call (on wake) hangs to simulate dead socket
      },
      play: () => {},
      pause: () => {},
      seekTo: () => {},
      stop: () => {},
      close: () => {},
    };

    const driver = createTizenAvPlayDriver({
      avplay: mockAvPlay,
      eventBus: bus,
      isLive: true,
      wakeTimeoutMs: 15,
    });
    await driver.load('https://cdn.example/live.m3u8');
    driver.suspend();
    await driver.restore();
    assert.deepEqual(wakeEvents, ['wake-failed']);
    driver.destroy();
  });

  it('handles VOD suspend/restore, fallback play/pause, negative time clamping, and INVALID_STATE throws', async () => {
    const bus = createEventBus();
    const events: string[] = [];
    bus.on('avplay:suspended', () => events.push('suspended'));
    bus.on('avplay:restored', () => events.push('restored'));

    const calls: unknown[][] = [];
    let listener: TizenAvPlayListener | null = null;
    const getListener = (): TizenAvPlayListener | null => listener;
    const mockAvPlay: TizenAvPlayApiLike = {
      open: (u: string) => { calls.push(['open', u]); },
      setListener: (l: TizenAvPlayListener) => { listener = l; },
      prepareAsync: (ok: () => void) => { ok(); },
      play: () => { calls.push(['play']); },
      pause: () => { calls.push(['pause']); },
      seekTo: (ms: number) => { calls.push(['seek', ms]); },
      stop: () => { throw new Error('INVALID_STATE'); },
      close: () => { throw new Error('INVALID_STATE'); },
      suspend: () => { calls.push(['suspend']); },
      restore: (u?: string, ms?: number, bPrepare?: boolean) => { calls.push(['restore', u, ms, bPrepare]); },
    };

    const driver = createTizenAvPlayDriver({ avplay: mockAvPlay, eventBus: bus });
    await driver.load('https://cdn.example/vod.mp4');
    getListener()?.oncurrentplaytime?.(-500);
    assert.equal(driver.getCurrentTimeSec(), 0);

    driver.seekToSec(-10);
    assert.ok(calls.some((c) => c[0] === 'seek' && c[1] === 0));

    driver.seekToSec(42.25);
    driver.suspend();
    driver.suspend(); // idempotent while suspended
    await driver.restore();
    await driver.restore(); // idempotent while active

    assert.ok(calls.some((c) => c[0] === 'restore' && c[1] === 'https://cdn.example/vod.mp4' && c[2] === 42250 && c[3] === false));
    assert.deepEqual(events, ['suspended', 'restored']);

    driver.stop();
    driver.destroy();
  });

  it('falls back to pause/play when suspend/restore are absent and closes handle when prepareAsync errors', async () => {
    const calls: unknown[][] = [];
    let failPrepare = false;
    const mockAvPlay: TizenAvPlayApiLike = {
      open: (u: string) => { calls.push(['open', u]); },
      setListener: () => {},
      prepareAsync: (ok: () => void, err: (e: unknown) => void) => {
        if (failPrepare) err(new Error('PLAYER_ERROR_NOT_SUPPORTED_FORMAT'));
        else ok();
      },
      play: () => { calls.push(['play']); },
      pause: () => { calls.push(['pause']); },
      seekTo: () => {},
      stop: () => { calls.push(['stop']); },
      close: () => { calls.push(['close']); },
    };

    const driver = createTizenAvPlayDriver({ avplay: mockAvPlay });
    await driver.load('https://cdn.example/tizen3-vod.mp4');
    driver.suspend();
    await driver.restore();
    assert.ok(calls.some((c) => c[0] === 'pause'));
    assert.ok(calls.some((c) => c[0] === 'play'));

    failPrepare = true;
    await assert.rejects(
      () => driver.load('https://cdn.example/bad.mp4', undefined, { isLive: true }),
      /NOT_SUPPORTED_FORMAT/,
    );
    assert.ok(calls.some((c) => c[0] === 'close'));
    driver.destroy();
  });

  it('emits wake-failed and WAKE_REANCHOR_FAILED when onLiveWakeReanchor rejects', async () => {
    const bus = createEventBus();
    const errors: string[] = [];
    bus.on('avplay:error', (d) => {
      if (d && typeof d === 'object') errors.push(String(Reflect.get(d, 'code')));
    });

    const mockAvPlay: TizenAvPlayApiLike = {
      open: () => {},
      setListener: () => {},
      prepareAsync: (ok: () => void) => { ok(); },
      play: () => {},
      pause: () => {},
      seekTo: () => {},
      stop: () => {},
      close: () => {},
    };

    const driver = createTizenAvPlayDriver({
      avplay: mockAvPlay,
      eventBus: bus,
      isLive: true,
      onLiveWakeReanchor: async () => {
        throw new Error('token refresh failed');
      },
    });
    await driver.load('https://cdn.example/live.m3u8');
    driver.suspend();
    await driver.restore();
    assert.deepEqual(errors, ['WAKE_REANCHOR_FAILED']);
    driver.destroy();
  });
});
