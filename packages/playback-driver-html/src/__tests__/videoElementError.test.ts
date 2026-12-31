import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createVideoElementDriver } from '#playback-driver-html/createVideoElementDriver';

const createErrorMockVideo = () => {
  const listeners = new Map<string, (ev?: unknown) => void>();
  return {
    currentTime: 0,
    duration: 120,
    playbackRate: 1,
    src: '',
    error: null as { code: number; message: string } | null,
    addEventListener(name: string, fn: (ev: unknown) => void) {
      listeners.set(name, fn);
    },
    removeEventListener(name: string) {
      listeners.delete(name);
    },
    trigger(name: string) {
      listeners.get(name)?.();
    },
    hasListener: (name: string) => listeners.has(name),
    load() {},
    play: async () => undefined,
  };
};

describe('DirectPlay startup MEDIA_ERR_DECODE propagation (#328)', () => {
  it('emits video:error, playback:error, and playback:decode-error on startup decode failure and cleans up on destroy', async () => {
    const eventBus = createEventBus();
    const videoEl = createErrorMockVideo();
    const driver = createVideoElementDriver({ videoElement: videoEl, eventBus });

    const seen: Array<{ event: string; payload: Record<string, unknown> }> = [];
    eventBus.on('video:error', (payload) => seen.push({ event: 'video:error', payload: payload as Record<string, unknown> }));
    eventBus.on('playback:error', (payload) => seen.push({ event: 'playback:error', payload: payload as Record<string, unknown> }));
    eventBus.on('playback:decode-error', (payload) => seen.push({ event: 'playback:decode-error', payload: payload as Record<string, unknown> }));

    await driver.loadStream({ streamUrl: 'https://jf.local/videos/1/stream.mp4', format: 'direct' });
    videoEl.error = { code: 3, message: 'MEDIA_ERR_DECODE: corrupt frame' };
    videoEl.trigger('error');

    assert.equal(seen.length, 3);
    assert.equal(seen[2]?.payload['isDecodeError'], true);
    assert.equal(seen[2]?.payload['isStartup'], true);
    assert.equal(seen[2]?.payload['format'], 'direct');

    driver.destroy();
    assert.equal(videoEl.hasListener('error'), false);
  });
});
