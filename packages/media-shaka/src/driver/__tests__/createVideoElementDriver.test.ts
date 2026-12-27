import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createVideoElementDriver } from '#src/driver/createVideoElementDriver';

function createMockVideoElement() {
  const listeners = new Map<string, (ev?: unknown) => void>();
  return {
    currentTime: 0,
    duration: 120,
    playbackRate: 1,
    src: '',
    buffered: {
      length: 1,
      start: () => 0.4,
      end: () => 25,
    },
    addEventListener(name: string, fn: (ev: unknown) => void) {
      listeners.set(name, fn);
    },
    removeEventListener(name: string) {
      listeners.delete(name);
    },
    trigger(name: string) {
      listeners.get(name)?.();
    },
    load() {},
    play: async () => undefined,
  };
}

describe('createVideoElementDriver', () => {
  let eventBus: ReturnType<typeof createEventBus>;
  let videoEl: ReturnType<typeof createMockVideoElement>;
  let sut: ReturnType<typeof createVideoElementDriver>;

  beforeEach(() => {
    eventBus = createEventBus();
    videoEl = createMockVideoElement();
    sut = createVideoElementDriver({
      videoElement: videoEl,
      deviceContext: {
        playbackProfile: {
          maxBitrateKbps: 6000,
          bufferGoalSec: 15,
          gapJumpToleranceSec: 0.8,
          lowMemoryMode: true,
          reduceVideoMemory: true,
          legacyDeviceCompatibility: false,
          adVideoFormats: ['video/mp4'],
          adVideoMaxResolution: 1080,
          adVideoMaxBitrate: 4000,
          drmSystems: ['com.widevine.alpha'],
        },
      },
      eventBus,
      useShakaByDefault: false,
    });
  });

  it('skips gap jumps while the video is actively seeking, then recovers gaps once seeking settles', async () => {
    await sut.loadStream({ streamUrl: 'https://cdn.example.com/live.m3u8', format: 'hls' });
    videoEl.currentTime = 0;
    Reflect.set(videoEl, 'seeking', true);
    videoEl.trigger('waiting');
    assert.equal(videoEl.currentTime, 0, 'active seeks must not be hijacked by buffered-gap jumps');
    assert.equal(sut.getQos().gapJumpCount, 0);

    Reflect.set(videoEl, 'seeking', false);
    videoEl.trigger('waiting');
    assert.ok(videoEl.currentTime >= 0.4);
    assert.equal(sut.getQos().gapJumpCount, 1);
    sut.destroy();
  });

  it('recovers micro-gaps on waiting and emits canonical playback:gap-jumped / playback:stall / playback:recovered', async () => {
    const seen: string[] = [];
    eventBus.on('playback:gap-jumped', () => seen.push('gap'));
    eventBus.on('playback:stall', () => seen.push('stall'));
    eventBus.on('playback:recovered', () => seen.push('recovered'));

    await sut.loadStream({ streamUrl: 'https://cdn.example.com/a.mp4', format: 'direct' });
    videoEl.currentTime = 0;
    videoEl.trigger('waiting');
    assert.ok(videoEl.currentTime >= 0.4);
    assert.equal(sut.getQos().gapJumpCount, 1);

    videoEl.buffered = { length: 0, start: () => 0, end: () => 0 };
    videoEl.trigger('waiting');
    videoEl.trigger('playing');

    assert.equal(sut.getQos().rebufferCount, 1);
    assert.deepEqual(seen, ['gap', 'stall', 'recovered']);
    sut.destroy();
  });

  it('rejects a never-settling Shaka adaptive load at loadTimeoutMs instead of hanging or falling back silently', async () => {
    const hangingVideo = createMockVideoElement();
    let destroyed = false;
    class HangingShakaPlayer {
      static isBrowserSupported() { return true; }
      async attach() {}
      configure() {}
      load() { return new Promise<void>(() => {}); }
      addEventListener() {}
      removeEventListener() {}
      async destroy() { destroyed = true; }
    }
    const hangingDriver = createVideoElementDriver({
      videoElement: hangingVideo,
      shakaModule: { Player: HangingShakaPlayer },
      loadTimeoutMs: 20,
    });

    await assert.rejects(
      () => hangingDriver.loadStream({ streamUrl: 'https://cdn.example.com/live.m3u8', format: 'hls' }),
      /Stream load timed out after 20 ms/,
    );
    assert.equal(hangingVideo.src, '', 'timeout must not mask failure with a silent native fallback');
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(destroyed, true);
    hangingDriver.destroy();
  });

  it('clamps playback rates to the shared 0.25x-4x range instead of the legacy 0.5x-2x range', () => {
    assert.equal(sut.setRate(3), 3);
    assert.equal(videoEl.playbackRate, 3);
    assert.equal(sut.setRate(0.25), 0.25);
    assert.equal(sut.setRate(9), 4);
    assert.equal(sut.setRate(0.1), 0.25);
    assert.equal(sut.setRate(Number.NaN), 1);
    sut.destroy();
  });

  it('toggles native HTML5 video.textTracks when playing live HLS without an external adapter', () => {
    const nativeTracks = [
      { kind: 'subtitles', language: 'en', label: 'English', mode: 'disabled' },
      { kind: 'captions', language: 'es', label: 'Spanish', mode: 'disabled' },
    ];
    Reflect.set(videoEl, 'textTracks', nativeTracks);

    sut.selectTextTrack('en-US');
    assert.equal(nativeTracks[0]?.mode, 'showing');
    assert.equal(nativeTracks[1]?.mode, 'disabled');

    sut.selectTextTrack('off');
    assert.equal(nativeTracks[0]?.mode, 'disabled');
    assert.equal(nativeTracks[1]?.mode, 'disabled');
    sut.destroy();
  });
});
