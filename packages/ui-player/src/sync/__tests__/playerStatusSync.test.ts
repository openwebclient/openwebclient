import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { DEFAULT_PLAYER_STATE } from '#player/constants';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { hasActiveMedia, syncBanners, syncQos, syncStatusAndButtons } from '#player/sync/playerStatusSync';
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

  it('disables play-next and download with plain-language reasons when unsupported and shows busy commands', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const els = el._els;

    syncStatusAndButtons(els, { ...DEFAULT_PLAYER_STATE });
    syncBanners(els, { ...DEFAULT_PLAYER_STATE }, '');
    assert.equal(els.nb?.disabled, true);
    assert.equal(els.nb?.getAttribute('aria-label'), 'No next item queued');
    assert.equal(els.nb?.title, 'No next item queued');
    assert.equal(els.upNextBanner.style.display, 'none');
    assert.equal(els.db?.disabled, true);
    assert.equal(els.db?.getAttribute('aria-label'), 'Load a title to download it');
    assert.equal(els.db?.title, 'Load a title to download it');

    const readyState = {
      ...DEFAULT_PLAYER_STATE,
      status: 'playing',
      item: { id: 'item-1', title: 'Sintel' },
      upNextItem: { id: 'item-2', title: 'Next Item' },
      upNextCountdownSec: 0,
    };
    syncStatusAndButtons(els, readyState);
    syncBanners(els, readyState, '');
    assert.equal(els.upNextBanner.style.display, 'none', 'banner stays hidden during normal playback before countdown');
    assert.equal(els.nb?.disabled, false);
    assert.equal(els.nb?.title, 'Play next: Next Item');
    assert.equal(els.db?.disabled, false);
    assert.equal(els.db?.title, 'Download offline');

    syncBanners(els, { ...readyState, isLive: true, upNextCountdownSec: 10 }, '');
    assert.equal(els.upNextBanner.style.display, 'none', 'live streams never show Up Next banner');

    syncBanners(els, { ...readyState, upNextCountdownSec: 5 }, '');
    assert.equal(els.upNextBanner.style.display, 'flex');
    assert.ok(els.upNextText.textContent?.includes('Up Next: Next Item in 5s'));

    syncBanners(els, { ...readyState, upNextCountdownSec: 5 }, '', null, true);
    assert.equal(els.upNextBanner.style.display, 'none', 'dismissing Up Next hides banner');

    syncBanners(els, readyState, '', PLAYER_COMMAND.PLAY_NEXT);
    assert.equal(els.nb?.disabled, false, 'busy play-next stays focusable while guarded');
    assert.equal(els.nb?.getAttribute('aria-disabled'), 'true');
    assert.equal(els.nb?.getAttribute('aria-busy'), 'true');
    assert.equal(els.nb?.textContent, 'Loading…');

    syncStatusAndButtons(els, readyState, PLAYER_COMMAND.DOWNLOAD);
    assert.equal(els.db?.disabled, false, 'busy download stays focusable while guarded');
    assert.equal(els.db?.getAttribute('aria-disabled'), 'true');
    assert.equal(els.db?.getAttribute('aria-busy'), 'true');
    assert.equal(els.db?.textContent, 'Downloading…');

    syncStatusAndButtons(els, { ...readyState, status: 'paused', loadingState: 'idle', durationSec: 100, autoplayBlocked: true });
    assert.equal(els.pauseOverlay?.hidden, false);
    assert.equal(els.pauseLabel?.textContent, 'Click to Play');

    syncStatusAndButtons(els, { ...readyState, status: 'paused', loadingState: 'idle', durationSec: 100, autoplayBlocked: false });
    assert.equal(els.pauseOverlay?.hidden, false);
    assert.equal(els.pauseLabel?.textContent, 'Paused');

    syncStatusAndButtons(els, { ...readyState, status: 'paused', loadingState: 'loading', durationSec: 100, autoplayBlocked: true });
    assert.equal(els.pauseOverlay?.hidden, true);
    el.disconnectedCallback();
  });
});
