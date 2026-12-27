import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE } from '@openwebclient/ui-player/constants';
import { extractTextTrackLabels, syncTimeline } from '@openwebclient/ui-player/playerViewSync';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

describe('playerViewSync', () => {
  it('extracts deduplicated text track labels and syncs timeline progress and scrubber bounds', () => {
    const labels = extractTextTrackLabels(
      [{ language: 'en-US' }, { language: 'und', originalTextId: 'CC1' }],
      { textTracks: [{ kind: 'captions', language: 'es-ES', label: 'Spanish' }, { kind: 'metadata', language: 'xx' }] },
    );
    assert.deepEqual(labels, ['en-US', 'CC1', 'es-ES']);

    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    syncTimeline(el._els, {
      ...DEFAULT_PLAYER_STATE,
      status: 'playing',
      positionSec: 50,
      durationSec: 200,
    });
    assert.equal(el._els.timeCurrent.textContent, '00:50');
    assert.equal(el._els.timeDuration.textContent, '03:20');
    assert.equal(el._els.scrubber.value, '50');
    assert.equal(el._els.scrubber.disabled, false);
    el.disconnectedCallback();
  });
});
