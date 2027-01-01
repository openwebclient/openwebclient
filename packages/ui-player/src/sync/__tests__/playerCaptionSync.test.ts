import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE } from '#player/constants';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { syncCaption } from '#player/sync/playerCaptionSync';
import { createInitialPlayerViewState } from '#player/sync/playerDefaults';
import { createPlayerPreferencesStore } from '#player/sync/playerPreferences';
import { mountComponent } from '#test-harness';

describe('playerCaptionSync', () => {
  it('renders active WebVTT cues and surfaces source-unavailable diagnostics', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);

    const diag = syncCaption(
      el._els,
      { ...DEFAULT_PLAYER_STATE, subtitleTrack: 'en-US', positionSec: 2 },
      '',
      [{ id: 'c-1', startSec: 1, endSec: 5, text: 'Synced line' }],
      {},
    );
    assert.equal(diag.status, 'active-cues');
    assert.equal(el._els.caption.textContent, 'Synced line');
    assert.equal(el._els.caption.style.display, 'block');

    const missing = syncCaption(
      el._els,
      { ...DEFAULT_PLAYER_STATE, subtitleTrack: 'en-US', isLive: true, positionSec: 2 },
      '',
      [],
      {},
    );
    assert.equal(missing.status, 'source-unavailable');
    assert.ok(el._els.subtitleStatus?.textContent?.includes('no embedded caption track'));
    assert.equal(el._els.caption.style.display, 'none');

    const burnIn = syncCaption(
      el._els,
      { ...DEFAULT_PLAYER_STATE, subtitleTrack: 'ja', positionSec: 2 },
      '',
      [],
      {
        subtitleLoadError: {
          kind: 'bitmap-burnin-required',
          message: 'Bitmap subtitle track requires server-side burn-in transcode',
          action: 'transcode-burn-in',
        },
      },
    );
    assert.equal(burnIn.status, 'bitmap-burnin-required');
    assert.equal(burnIn.action, 'transcode-burn-in');
    assert.equal(el._els.subtitleStatus?.getAttribute?.('data-action'), 'transcode-burn-in');

    // Offset sync shifts cue window deterministically
    syncCaption(
      el._els,
      { ...DEFAULT_PLAYER_STATE, subtitleTrack: 'en-US', positionSec: 0.5, subtitleOffsetMs: -1000 },
      '',
      [{ id: 'c-offset', startSec: 1.0, endSec: 2.0, text: 'Offset line' }],
      {},
    );
    assert.equal(el._els.caption.textContent, 'Offset line');

    // Persisted subtitleStyle preferences apply deterministically to caption overlay
    const values = new Map<string, string>();
    const store = createPlayerPreferencesStore({
      storage: {
        getItem: (k) => values.get(k) ?? null,
        setItem: (k, v) => { values.set(k, v); },
        removeItem: (k) => { values.delete(k); },
      },
    });
    store.update({ subtitleStyle: { fontSize: 'large', backgroundOpacity: 0.5, edgeStyle: 'outline', color: '#ffee00' } });
    const reloaded = createPlayerPreferencesStore({
      storage: {
        getItem: (k) => values.get(k) ?? null,
        setItem: (k, v) => { values.set(k, v); },
        removeItem: (k) => { values.delete(k); },
      },
    }).get();
    const initialViewState = createInitialPlayerViewState(reloaded);
    syncCaption(
      el._els,
      { ...initialViewState, subtitleTrack: 'en-US', positionSec: 2 },
      '',
      [{ id: 'c-style', startSec: 1, endSec: 5, text: 'Styled line' }],
      {},
    );
    assert.equal(el._els.caption.style.fontSize, '1.35rem');
    assert.equal(el._els.caption.style.backgroundColor, 'rgba(0, 0, 0, 0.5)');
    assert.equal(el._els.caption.style.color, '#ffee00');
    el.disconnectedCallback();
  });
});
