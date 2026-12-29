import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core';
import { SbcVideoPlayer } from '#player/SbcVideoPlayer';
import { executePlayerButtonCommand } from '#player/controllers/controlCommands';
import { MockElement, mountComponent } from '#test-harness';

function asMockElement(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

describe('startupWatchdog & stream-unavailable retry overlay (RFC-001-BUG-REGRESSION-TEST)', () => {
  it('surfaces Stream Unavailable / Retry overlay when stream stalls at readyState 0 past timeout and retries cleanly', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    el.ensureDom();
    const video = el._els?.video;
    assert.ok(video);

    let attempt = 0;
    Reflect.set(el, '_driver', {
      async loadStream(args: Record<string, unknown>) {
        attempt += 1;
        if (attempt >= 2) {
          Reflect.set(video, 'readyState', 4);
          Reflect.set(video, 'paused', false);
        } else {
          Reflect.set(video, 'readyState', 0);
          Reflect.set(video, 'paused', true);
        }
        return {
          activeEngine: 'shaka',
          streamUrl: String(args['streamUrl'] ?? ''),
          adapter: null,
          autoplay: { started: attempt >= 2, mutedFallback: false, blockedReason: null },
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
      streamUrl: 'https://example.invalid/live/ch-102.m3u8',
      format: 'hls',
      autoplay: true,
      loadTimeoutMs: 25,
    });

    assert.equal(el._els?.pauseOverlay?.hidden, true, 'Must not show Click to Play when readyState is 0');
    await new Promise((r) => setTimeout(r, 60));

    const errorOverlay = asMockElement(el._els?.errorOverlay);
    assert.ok(el._errorMessage.includes('Stream unavailable: timed out after 25 ms'));
    assert.equal(errorOverlay.hidden, false);
    assert.equal(errorOverlay.style['display'], 'flex');
    assert.ok(el._els?.errorDetail?.textContent?.includes('timed out'));
    assert.equal(el._els?.btnRetryStream?.disabled, false);

    assert.ok(el._els);
    executePlayerButtonCommand(el, el._els, 'retry-stream');
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(attempt, 2);
    assert.equal(el._errorMessage, '');
    assert.equal(errorOverlay.hidden, true);
    assert.equal(el.playerState.status, 'playing');
    el.disconnectedCallback();
  });

  it('surfaces Stream Unavailable / Retry overlay on fatal playback:error EventBus signal', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    el.ensureDom();
    const video = el._els?.video;
    assert.ok(video);
    Reflect.set(video, 'readyState', 4);
    Reflect.set(video, 'paused', false);

    const eventBus = createEventBus();
    Reflect.set(el, '_driver', {
      async loadStream(args: Record<string, unknown>) {
        return { activeEngine: 'shaka', streamUrl: String(args['streamUrl'] ?? ''), adapter: null };
      },
      getQos: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    });

    await el.loadMedia({
      streamUrl: 'https://example.invalid/live/ch-102.m3u8',
      format: 'hls',
      autoplay: true,
      eventBus,
      loadTimeoutMs: 200,
    });

    eventBus.emit('playback:error', { code: 1001, message: 'HTTP 502 Bad Gateway on segment' });
    assert.equal(el._errorMessage, 'HTTP 502 Bad Gateway on segment');
    assert.equal(el._els?.errorOverlay?.hidden, false);
    el.disconnectedCallback();
  });
});
