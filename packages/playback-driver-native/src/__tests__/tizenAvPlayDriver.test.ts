import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createTizenAvPlayDriver } from '#playback-driver-native/tizenAvPlayDriver';
import type { TizenAvPlayApiLike, TizenAvPlayListener } from '#playback-driver-native/types';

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
});
