import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bindNativeTextTrackListeners, loadPlayerSubtitles } from '@openwebclient/ui-player/controllers/subtitleLoader';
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
});
