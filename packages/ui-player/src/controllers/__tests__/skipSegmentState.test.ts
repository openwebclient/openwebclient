import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { DEFAULT_PLAYER_PREFERENCES, updatePlayerPreferences } from '#player/sync/playerPreferences';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import {
  clearSkipTracking,
  emitSkipOutcome,
  getSkipUiState,
  recordSkipUndo,
  resetSkipForMediaLoad,
  resolveSkipDuration,
  resolveSkipTarget,
  syncSkipItemContext,
} from '#player/controllers/skipSegmentState';
import { mountComponent } from '#test-harness';

describe('skipSegmentState', () => {
  it('resets per-media state, sanitizes segments, and clears one-shot keys on item change', () => {
    updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    const { el } = mountComponent(SbcVideoPlayer);
    try {
      el.playerState = { status: 'playing', item: { id: 'ep-1', title: 'Episode 1' } };
      const malformed: unknown[] = [
        { label: 'Intro', startSec: 10, endSec: 20 },
        { label: 'Zero', startSec: 15, endSec: 15 },
        null,
      ];
      resetSkipForMediaLoad(el, malformed as never);
      assert.deepEqual(el._skipSegments, [{ label: 'Intro', startSec: 10, endSec: 20 }]);
      assert.equal(el._lastSkip, null);
      assert.equal(el._skipStatusText, '');

      const keys = new Set<string>(['Intro:10:20']);
      el._skippedSegmentKeys = keys;
      const resolved = recordSkipUndo(el, { label: 'Intro', startSec: 10, endSec: 20 }, 12, 'auto');
      assert.deepEqual(resolved, { kind: 'intro', prompt: 'Skip Intro' });
      assert.equal(getSkipUiState(el).canUndo, true);
      assert.equal(getSkipUiState(el).statusText, 'Skipped Intro');

      syncSkipItemContext(el, keys);
      assert.equal(keys.size, 1, 'initial item context binding keeps keys until item changes');
      el.playerState = { item: { id: 'ep-2', title: 'Episode 2' } };
      syncSkipItemContext(el, keys);
      assert.equal(keys.size, 0);
      assert.equal(el._lastSkip, null);
      assert.equal(el._skipStatusText, '');

      keys.add('item:2');
      el._lastSkip = { segment: { label: 'Intro', startSec: 10, endSec: 20 }, previousSec: 3, previousStatus: 'playing', trigger: 'auto' };
      clearSkipTracking(el);
      assert.equal(keys.size, 0);
      assert.equal(el._lastSkip, null);
      assert.equal(el._skipStatusText, '');
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('resolves clamped targets and emits outro handoff without a play-next action', () => {
    updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    try {
      el.playerState = {
        status: 'playing',
        item: { id: 'ep-1', title: 'Episode 1' },
        durationSec: 100,
        upNextItem: { id: 'ep-2', title: 'Episode 2' },
      };
      assert.equal(resolveSkipDuration(el, null), 100);
      assert.equal(resolveSkipTarget({ label: 'Outro', startSec: 90, endSec: 130 }, 95, 100), 100);
      assert.equal(resolveSkipTarget({ label: 'Intro', startSec: 10, endSec: 20 }, 12, 100), 20);

      emitSkipOutcome(el, { label: 'Intro', startSec: 10, endSec: 20 }, 'intro', 'Skip Intro', 'auto', 20);
      assert.ok(dispatched.some((e) => e.type === 'sbc-auto-skip' && e.detail['segmentType'] === 'intro'));
      assert.equal(dispatched.some((e) => e.type === 'sbc-skip-outro'), false);

      emitSkipOutcome(el, { label: 'Outro', startSec: 90, endSec: 100 }, 'outro', 'Skip Outro', 'manual', 100);
      const outro = dispatched.find((e) => e.type === 'sbc-skip-outro');
      assert.equal(outro?.detail['segmentType'], 'outro');
      assert.equal((outro?.detail['upNextItem'] as { id?: string } | undefined)?.id, 'ep-2');
      assert.equal((outro?.detail['upNext'] as { id?: string } | undefined)?.id, 'ep-2');
      assert.equal(outro?.detail['autoplayNext'], false);
      const ended = dispatched.find((e) => e.type === 'sbc-player-ended');
      assert.equal(ended?.detail['reason'], 'skip-outro');
      assert.equal(ended?.detail['autoplayNext'], false);
      assert.equal(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['command'] === PLAYER_COMMAND.PLAY_NEXT), false);
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });
});
