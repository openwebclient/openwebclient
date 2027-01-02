import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createVideoElementDriver } from '@openwebclient/playback-driver-html';
import { createShakaStreamEngine } from '@openwebclient/playback-driver-shaka';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { MockElement, mountComponent } from '#test-harness';

function asMockElement(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

function buildMinimalBif(frameCount = 2): Uint8Array {
  const headerSize = 64;
  const indexSize = (frameCount + 1) * 8;
  const frameBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const total = headerSize + indexSize + frameCount * frameBytes.length;
  const buf = new ArrayBuffer(total);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);
  bytes.set([0x89, 0x42, 0x49, 0x46, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  view.setUint32(8, 0, true);
  view.setUint32(12, frameCount, true);
  view.setUint32(16, 1000, true);
  let dataOffset = headerSize + indexSize;
  for (let i = 0; i < frameCount; i += 1) {
    view.setUint32(headerSize + i * 8, i * 10, true);
    view.setUint32(headerSize + i * 8 + 4, dataOffset, true);
    bytes.set(frameBytes, dataOffset);
    dataOffset += frameBytes.length;
  }
  view.setUint32(headerSize + frameCount * 8, 0xffffffff, true);
  view.setUint32(headerSize + frameCount * 8 + 4, dataOffset, true);
  return bytes;
}

describe('loadMediaController', () => {
  it('should show the aria-live loading overlay during initial load and clear it on canplay/playing', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const overlay = asMockElement(el._els.loadingOverlay);
    const label = asMockElement(el._els.loadingLabel);
    const video = asMockElement(el._els.video);
    assert.equal(overlay.style['display'], 'none');
    assert.equal(overlay.getAttribute('aria-live'), 'polite');

    Reflect.set(el, '_driver', {
      async loadStream() {
        return { engine: 'shaka', adapter: null };
      },
      getQos: () => ({ bitrateKbps: 4800 }),
      getActiveAdapter: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => {},
      destroy() {},
    });

    const loading = el.loadMedia({ streamUrl: 'https://cdn.example.com/live.m3u8', format: 'hls' });
    assert.equal(el._state.loadingState, 'loading');
    assert.equal(overlay.style['display'], 'flex');
    assert.equal(overlay.getAttribute('aria-hidden'), 'false');
    assert.equal(overlay.getAttribute('data-state'), 'loading');
    assert.equal(label.textContent, 'Loading stream…');

    await loading;
    assert.equal(el._state.loadingState, 'loading', 'overlay stays visible until the browser reports playable media');

    video.dispatchEvent({ type: 'canplay' });
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(overlay.style['display'], 'none');
    assert.equal(overlay.getAttribute('aria-hidden'), 'true');

    el._state = { ...el._state, loadingState: 'loading' };
    el.updateStatusAndButtons();
    assert.equal(overlay.style['display'], 'flex');
    video.dispatchEvent({ type: 'playing' });
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(overlay.style['display'], 'none');
    el.disconnectedCallback();
  });

  it('should load a stream with WebVTT subtitles and BIF trickplay frames and sync Shaka audio languages', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    Reflect.set(el, '_driver', {
      async loadStream() {
        return {
          engine: 'shaka',
          adapter: { getAudioLanguages: () => ['en-US', 'ja-JP'] },
        };
      },
      getQos: () => ({ bitrateKbps: 5400, droppedFrames: 0, bufferHealthSec: 12 }),
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => {},
      destroy() {},
    });

    const res = await el.loadMedia({
      streamUrl: 'https://cdn.example.com/master.mpd',
      format: 'dash',
      subtitlesText: 'WEBVTT\n\n00:00:01.000 --> 00:00:05.000\nHello world',
      bifBuffer: buildMinimalBif(2),
    });
    assert.ok(res);
    assert.equal(Reflect.get(res, 'engine'), 'shaka');
    assert.deepEqual(el._state.audioTracks, ['en-US', 'ja-JP']);
    assert.equal(el._cues.length, 1);
    assert.ok(el._bif);

    const missing = await el.loadMedia({ streamUrl: '' });
    assert.equal(missing, null);
    el.disconnectedCallback();
  });

  it('should quarantine invalid BIF buffers and surface stream loader errors in the error banner', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    Reflect.set(el, '_driver', {
      async loadStream() {
        throw new Error('Manifest 404');
      },
      getQos: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => {},
      destroy() {},
    });

    const res = await el.loadMedia({
      streamUrl: 'https://cdn.example.com/missing.mpd',
      bifBuffer: new Uint8Array([1, 2, 3]),
    });
    assert.equal(res, null);
    assert.equal(el._bif, null);
    assert.equal(el._errorMessage, 'Manifest 404');
    el.disconnectedCallback();
  });

  it('should pass the real video element (not the structural wrapper) to Shaka attach/load for HLS playback', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    const videoEl = el._els?.video;
    assert.ok(videoEl);

    const attachTargets: unknown[] = [];
    const loadedUrls: string[] = [];
    class RecordingShakaPlayer {
      static isBrowserSupported() { return true; }
      async attach(video: unknown) { attachTargets.push(video); }
      configure() {}
      async load(url: string) { loadedUrls.push(url); }
      addEventListener() {}
      removeEventListener() {}
      async destroy() {}
    }

    const res = await el.loadMedia({
      streamUrl: 'https://cdn.example.com/live.m3u8',
      format: 'hls',
      driverFactory: (opts) => createVideoElementDriver({
        ...opts,
        engines: [createShakaStreamEngine({ shakaModule: { Player: RecordingShakaPlayer } })],
      }),
    });
    assert.ok(res);
    assert.equal(Reflect.get(res, 'activeEngine'), 'shaka');
    assert.equal(attachTargets.length, 1);
    assert.equal(attachTargets[0], videoEl);
    assert.deepEqual(loadedUrls, ['https://cdn.example.com/live.m3u8']);
    el.disconnectedCallback();
  });

  it('should clear loading and surface an error when a driver loadStream never resolves within loadTimeoutMs', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const overlay = asMockElement(el._els.loadingOverlay);
    const errBanner = asMockElement(el._els.errBanner);
    Reflect.set(el, '_driver', {
      loadStream: () => new Promise(() => {}),
      getQos: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    });

    const res = await el.loadMedia({
      streamUrl: 'https://cdn.example.com/live.m3u8',
      format: 'hls',
      loadTimeoutMs: 20,
    });
    assert.equal(res, null);
    assert.equal(el._state.loadingState, 'idle');
    assert.ok(el._errorMessage.includes('Stream load timed out after 20 ms'));
    assert.equal(overlay.style['display'], 'none');
    assert.equal(errBanner.style['display'], 'flex');
    assert.ok(errBanner.textContent.includes('Stream load timed out after 20 ms'));
    el.disconnectedCallback();
  });

  it('should time out a never-settling Shaka HLS load through the real driver and report the error', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const overlay = asMockElement(el._els.loadingOverlay);
    const errBanner = asMockElement(el._els.errBanner);
    class HangingShakaPlayer {
      static isBrowserSupported() { return true; }
      async attach() {}
      configure() {}
      load() { return new Promise<void>(() => {}); }
      addEventListener() {}
      removeEventListener() {}
      async destroy() {}
    }

    const res = await el.loadMedia({
      streamUrl: 'https://cdn.example.com/live.m3u8',
      format: 'hls',
      driverFactory: (opts) => createVideoElementDriver({
        ...opts,
        engines: [createShakaStreamEngine({ shakaModule: { Player: HangingShakaPlayer }, loadTimeoutMs: 20 })],
      }),
      loadTimeoutMs: 20,
    });
    assert.equal(res, null);
    assert.equal(el._state.loadingState, 'idle');
    assert.ok(el._errorMessage.includes('Stream load timed out after 20 ms'));
    assert.equal(overlay.style['display'], 'none');
    assert.equal(errBanner.style['display'], 'flex');
    el.disconnectedCallback();
  });

  it('should never render third-party iframes, require streamGatewayUrl for YouTube/RTSP, and play natively via gateway or blob URL', async () => {
    const { el, root } = mountComponent(SbcVideoPlayer);
    assert.equal(root.querySelector('iframe'), null);

    const ytBlocked = await el.loadNetworkUrl('https://youtu.be/dQw4w9WgXcQ?t=30', { autoplay: true });
    assert.equal(ytBlocked, null);
    assert.ok(el._errorMessage.includes('iframe embeds are disabled'));

    const blocked = await el.loadNetworkUrl('rtsp://cam.local:554/front');
    assert.equal(blocked, null);
    assert.ok(el._errorMessage.includes('streamGatewayUrl'));

    const loadedHistory: Array<Record<string, unknown>> = [];
    Reflect.set(el, '_driver', {
      async loadStream(args: Record<string, unknown>) {
        loadedHistory.push(args);
        return { activeEngine: 'shaka', streamUrl: String(args['streamUrl'] ?? ''), adapter: null };
      },
      getQos: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    });

    const ytProxied = await el.loadNetworkUrl('https://youtu.be/dQw4w9WgXcQ', {
      streamGatewayUrl: 'http://localhost:8097/stream?url={url}',
    });
    assert.equal(ytProxied?.activeEngine, 'shaka');
    const ytArgs = loadedHistory.at(-1);
    assert.ok(typeof ytArgs?.['streamUrl'] === 'string' && ytArgs['streamUrl'].startsWith('http://localhost:8097/stream?url=https%3A%2F%2Fwww.youtube.com'));

    const proxied = await el.loadNetworkUrl('rtsp://cam.local:554/front', {
      streamGatewayUrl: 'https://gw.local/hls',
    });
    assert.equal(proxied?.activeEngine, 'shaka');
    const rtspArgs = loadedHistory.at(-1);
    assert.equal(rtspArgs?.['format'], 'hls');
    assert.ok(typeof rtspArgs?.['streamUrl'] === 'string' && rtspArgs['streamUrl'].startsWith('https://gw.local/hls?source=rtsp'));

    const localRes = await el.loadNetworkUrl('blob:https://openclient.local/my-video');
    assert.equal(localRes?.activeEngine, 'shaka');
    const localArgs = loadedHistory.at(-1);
    assert.equal(localArgs?.['format'], 'direct');
    el.disconnectedCallback();
  });

  it('syncs #btn-mute and #btn-unmute-overlay on autoplay mutedFallback and resets prior forced mute on next load', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    el.ensureDom();
    const video = el._els?.video;
    assert.ok(video);
    video.muted = false;
    video.volume = 1;

    let simulateMutedFallback = true;
    Reflect.set(el, '_driver', {
      async loadStream(args: Record<string, unknown>) {
        if (simulateMutedFallback) video.muted = true;
        return {
          activeEngine: 'shaka',
          streamUrl: String(args['streamUrl'] ?? ''),
          adapter: null,
          autoplay: { started: true, mutedFallback: simulateMutedFallback, blockedReason: simulateMutedFallback ? 'NotAllowedError' : null },
        };
      },
      getQos: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    });

    await el.loadMedia({ streamUrl: 'https://example.invalid/one.mpd', format: 'dash', autoplay: true });
    assert.equal(el._autoplayMuted, true);
    assert.equal(el._els?.btnMute.getAttribute('data-muted'), 'true');
    assert.equal(el._els?.btnUnmuteOverlay?.hidden, false);

    el._els?.btnUnmuteOverlay?.click();
    assert.equal(video.muted, false);
    assert.equal(el._autoplayMuted, false);
    assert.equal(el._els?.btnUnmuteOverlay?.hidden, true);

    await el.loadMedia({ streamUrl: 'https://example.invalid/two.mpd', format: 'dash', autoplay: true });
    assert.equal(el._autoplayMuted, true);

    simulateMutedFallback = false;
    await el.loadMedia({ streamUrl: 'https://example.invalid/three.mpd', format: 'dash', autoplay: true });
    assert.equal(video.muted, false);
    assert.equal(el._autoplayMuted, false);
    assert.equal(el._els?.btnUnmuteOverlay?.hidden, true);
    el.disconnectedCallback();
  });

  it('sets paused status, autoplayBlocked, poster, and #pause-overlay when autoplay is blocked', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    el.ensureDom();
    const video = el._els?.video;
    assert.ok(video);
    Reflect.set(video, 'paused', true);

    Reflect.set(el, '_driver', {
      async loadStream(args: Record<string, unknown>) {
        return {
          activeEngine: 'shaka',
          streamUrl: String(args['streamUrl'] ?? ''),
          adapter: null,
          autoplay: { started: false, mutedFallback: false, blockedReason: 'NotAllowedError' },
        };
      },
      getQos: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    });

    await el.loadMedia({
      streamUrl: 'https://example.invalid/blocked.mpd',
      format: 'dash',
      autoplay: true,
      posterUrl: 'https://example.invalid/poster.jpg',
    });

    assert.equal(video.poster, 'https://example.invalid/poster.jpg');
    assert.equal(el.playerState.status, 'paused');
    assert.equal(el.playerState.loadingState, 'idle');
    assert.equal(el.playerState.autoplayBlocked, true);
    assert.equal(el._els?.pauseOverlay?.hidden, false);
    assert.equal(el._els?.pauseLabel?.textContent, 'Click to Play');
    el.disconnectedCallback();
  });

  it('starts loadStream immediately without awaiting a pending subtitle fetch and tolerates subtitle errors', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    let resolveSubtitles!: (text: string | null) => void;
    let loadStreamStarted = false;

    Reflect.set(el, '_driver', {
      async loadStream(args: Record<string, unknown>) {
        loadStreamStarted = true;
        return { activeEngine: 'shaka', streamUrl: String(args['streamUrl'] ?? ''), adapter: null };
      },
      getQos: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    });

    const res = await el.loadMedia({
      streamUrl: 'https://cdn.example.com/movie.mpd',
      format: 'dash',
      subtitlesUrl: 'https://cdn.example.com/subs.vtt',
      subtitleFetcher: () => new Promise<string | null>((resolve) => { resolveSubtitles = resolve; }),
    });

    assert.equal(loadStreamStarted, true, 'loadStream must start without waiting for subtitleFetcher');
    assert.ok(res);

    resolveSubtitles('WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nLate cue');
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(el._cues.length, 1);

    const errRes = await el.loadMedia({
      streamUrl: 'https://cdn.example.com/movie2.mpd',
      format: 'dash',
      subtitlesUrl: 'https://cdn.example.com/bad-subs.vtt',
      subtitleFetcher: async () => { throw new Error('Subtitle 500'); },
    });
    assert.ok(errRes, 'subtitle fetch rejection must not abort loadMedia');
    await new Promise((resolve) => setTimeout(resolve, 0));
    el.disconnectedCallback();
  });
});
