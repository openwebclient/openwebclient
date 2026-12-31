import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bindNativeTextTrackListeners, loadPlayerSubtitles } from '#player/controllers/subtitleLoader';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

describe('subtitleLoader', () => {
  it('parses WebVTT subtitles, classifies invalid payloads, and binds native textTrack listeners', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    await loadPlayerSubtitles(el, {
      subtitlesText: 'WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nLine one',
    });
    assert.equal(el._cues.length, 1);
    assert.equal(el._subtitleLoadError, null);

    await loadPlayerSubtitles(el, { subtitlesText: 'INVALID_PAYLOAD' });
    assert.equal(el._cues.length, 0);
    assert.equal(Reflect.get(el, '_subtitleLoadError')?.kind, 'parse-error');

    let tracksChanged = 0;
    const unbind = bindNativeTextTrackListeners(el, () => { tracksChanged += 1; });
    unbind();
    assert.equal(tracksChanged, 0);
    el.disconnectedCallback();
  });

  it('falls back across ordered URLs and surfaces burn-in and retry diagnostics', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    await loadPlayerSubtitles(el, {
      subtitlesUrl: 'https://jf.local/Stream.vtt',
      subtitleFallbackUrls: ['https://jf.local/Stream.srt'],
      subtitleFetcher: async (url) => {
        if (url.endsWith('.vtt')) throw new Error('500');
        return '1\n00:00:01,000 --> 00:00:03,000\nRecovered cue';
      },
    });
    assert.equal(el._cues.length, 1);
    assert.equal(el._subtitleFallbackActive, true);
    assert.equal(el._subtitleLoadError, null);
    el.disconnectedCallback();

    const { el: elBurnIn } = mountComponent(SbcVideoPlayer);
    await loadPlayerSubtitles(elBurnIn, {
      subtitleRequiresServerBurnIn: true,
    });
    assert.ok(elBurnIn._subtitleLoadError);
    assert.equal(elBurnIn._subtitleLoadError.kind, 'bitmap-burnin-required');
    assert.equal(elBurnIn._subtitleLoadError.action, 'transcode-burn-in');
    elBurnIn.disconnectedCallback();

    const { el: elRetry } = mountComponent(SbcVideoPlayer);
    await loadPlayerSubtitles(elRetry, {
      subtitleFallbackUrls: ['https://jf.local/Stream.vtt', 'https://jf.local/Stream.ass'],
      subtitleFetcher: async () => null,
    });
    assert.ok(elRetry._subtitleLoadError);
    assert.equal(elRetry._subtitleLoadError.kind, 'extraction-failed');
    assert.equal(elRetry._subtitleLoadError.action, 'retry');
    elRetry.disconnectedCallback();
  });
});
