import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE } from '@openwebclient/ui-player/constants';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { hasActiveMedia, syncBanners, syncQos, syncStatusAndButtons } from '@openwebclient/ui-player/sync/playerStatusSync';
import { mountComponent } from '#test-harness';

describe('playerStatusSync', () => {
  it('syncs active media detection, status pill, banners, and QoS readout', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const els = el._els;
    assert.equal(hasActiveMedia(els, DEFAULT_PLAYER_STATE), false);

    const activeState = {
      ...DEFAULT_PLAYER_STATE,
      status: 'playing',
      durationSec: 120,
      positionSec: 4,
      autoplayNext: true,
      activeSkipSegment: { label: 'Intro', startSec: 0, endSec: 20 },
      upNextItem: { id: '2', title: 'Next Ep' },
      upNextCountdownSec: 5,
      contentRating: { rating: 'TV-14', descriptors: ['Action'], visibleSec: 8 },
    };
    assert.equal(hasActiveMedia(els, activeState), true);

    syncStatusAndButtons(els, activeState);
    assert.equal(els.btnPlay.textContent, 'Pause');
    assert.equal(els.btnAutoplay?.textContent, 'Autoplay: On');
    assert.equal(els.btnSkip.textContent, 'Skip Intro');
    assert.equal(els.ratingOverlay?.textContent, 'Rated TV-14 · Action');

    syncBanners(els, activeState, 'Stream error');
    assert.equal(els.errBanner.style.display, 'flex');
    assert.ok(els.upNextText.textContent?.includes('Next Ep'));

    syncQos(els, activeState, { startupTimeMs: 50, rebufferCount: 1, rebufferDurationMs: 200, gapJumpCount: 0, activeEngine: 'shaka' }, null, true);
    assert.ok(els.qosBar.textContent?.includes('engine=shaka'));
    el.disconnectedCallback();
  });
});
