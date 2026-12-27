import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE } from '@openwebclient/ui-player/constants';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { syncCaption } from '@openwebclient/ui-player/sync/playerCaptionSync';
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
    el.disconnectedCallback();
  });
});
