import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadPlayerSubtitles } from '#player/controllers/subtitleLoader';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import type { JassubConstructorLike } from '@openwebclient/subtitle-ass/lazyJassubLoader';
import { mountComponent } from '#test-harness';

const SAMPLE_ASS = [
  '[Script Info]',
  'Title: Test',
  '[Events]',
  'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  'Dialogue: 0,0:00:01.00,0:00:03.00,Default,,0,0,0,,{\\b1}Styled ASS cue{\\b0}',
].join('\n');

describe('subtitleLoader (jassub lazy wiring)', () => {
  it('forwards jassubLoader, jassubWorkerUrl, and jassubWasmUrl to createLazyJassubBridge when assSubtitleUrl loads', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    el.ensureDom();

    let loaderCalls = 0;
    const capturedOpts: Array<ConstructorParameters<JassubConstructorLike>[0]> = [];
    let trackSet = '';
    let destroyed = false;

    class MockJassub {
      constructor(opts: ConstructorParameters<JassubConstructorLike>[0]) {
        capturedOpts.push(opts);
      }
      setTrack(content: string): void { trackSet = content; }
      resize(): void {}
      destroy(): void { destroyed = true; }
    }

    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(SAMPLE_ASS, { status: 200 })) as typeof fetch;
    try {
      await loadPlayerSubtitles(el, {
        assSubtitleUrl: 'https://jf.local/Videos/anime-1/Subtitles/2/Stream.ass',
        fontAttachmentUrls: ['https://jf.local/Fonts/Noto.woff2'],
        jassubWorkerUrl: '/assets/jassub/worker.js',
        jassubWasmUrl: '/assets/jassub/jassub-worker.wasm',
        jassubLoader: async () => {
          loaderCalls += 1;
          return MockJassub;
        },
      });
    } finally {
      globalThis.fetch = origFetch;
    }

    assert.equal(loaderCalls, 1);
    assert.equal(capturedOpts.length, 1);
    const receivedOpts = capturedOpts[0];
    assert.ok(receivedOpts);
    assert.equal(receivedOpts.workerUrl, '/assets/jassub/worker.js');
    assert.equal(receivedOpts.wasmUrl, '/assets/jassub/jassub-worker.wasm');
    assert.deepEqual(receivedOpts.fonts, ['https://jf.local/Fonts/Noto.woff2']);
    assert.equal(trackSet, SAMPLE_ASS);
    assert.equal(el._assBridge?.backend, 'wasm-libass');
    assert.equal(el._cues.length, 1);

    el._assBridge?.destroy();
    assert.equal(destroyed, true);
    el.disconnectedCallback();
  });

  it('never invokes jassubLoader during non-ASS WebVTT/SRT playback', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    let loaderCalls = 0;

    await loadPlayerSubtitles(el, {
      subtitlesText: 'WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nPlain VTT cue',
      jassubWorkerUrl: '/assets/jassub/worker.js',
      jassubWasmUrl: '/assets/jassub/jassub-worker.wasm',
      jassubLoader: async () => {
        loaderCalls += 1;
        return null;
      },
    });

    assert.equal(loaderCalls, 0);
    assert.equal(el._cues.length, 1);
    assert.equal(el._assBridge ?? null, null);
    el.disconnectedCallback();
  });
});
