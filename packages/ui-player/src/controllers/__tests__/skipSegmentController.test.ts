import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { DEFAULT_PLAYER_PREFERENCES, getPlayerPreferences, updatePlayerPreferences } from '#player/sync/playerPreferences';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { getPlayerControlRow, handlePlayerShortcutKey } from '#player/controllers/keyboardShortcuts';
import { MockElement, mountComponent, type DispatchedEvent } from '#test-harness';

function asMock(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

function hasEvent(dispatched: DispatchedEvent[], type: string, detail?: Record<string, unknown>): boolean {
  return dispatched.some((entry) => entry.type === type && (!detail || Object.entries(detail).every(([key, value]) => entry.detail[key] === value)));
}

function mountPlayingPlayer(): ReturnType<typeof mountComponent<SbcVideoPlayer>> {
  const mounted = mountComponent(SbcVideoPlayer);
  mounted.el.playerState = {
    status: 'playing', item: { id: 'ep-1', title: 'Episode 1' }, durationSec: 120, positionSec: 0,
    upNextItem: { id: 'ep-2', title: 'Episode 2' },
  };
  assert.ok(mounted.el._els);
  const video = asMock(mounted.el._els.video);
  video.duration = 120;
  return mounted;
}

describe('skipSegmentController', () => {
  it('manual mode shows per-segment prompt, skips on click, exposes undo, and restores position', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, skipMode: 'manual' });
    const { el, root, dispatched } = mountPlayingPlayer();
    try {
      el._skipSegments = [{ label: 'Intro', startSec: 10, endSec: 30 }];
      const video = asMock(el._els?.video);
      video.currentTime = 15;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 15);
      assert.equal(el._state.activeSkipSegment?.label, 'Intro');
      assert.equal(hasEvent(dispatched, 'sbc-auto-skip'), false);

      const btnSkip = asMock(root.querySelector('#btn-skip'));
      assert.equal(btnSkip.style['display'], 'inline-block');
      assert.equal(btnSkip.textContent, 'Skip Intro');
      assert.equal(asMock(root.querySelector('#btn-undo-skip')).style['display'], 'none');

      btnSkip.click();
      assert.equal(video.currentTime, 30);
      assert.equal(el._state.activeSkipSegment, null);
      assert.ok(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.SKIP, positionSec: 30 }));
      assert.ok(hasEvent(dispatched, 'sbc-skip-segment', { segmentType: 'intro', trigger: 'manual', targetSec: 30 }));
      const undo = asMock(root.querySelector('#btn-undo-skip'));
      assert.equal(undo.style['display'], 'inline-block');
      assert.equal(el._els?.skipStatus?.textContent, 'Skipped Intro');

      undo.click();
      assert.equal(video.currentTime, 15);
      assert.equal(el._state.positionSec, 15);
      assert.ok(hasEvent(dispatched, 'sbc-skip-undo', { segmentType: 'intro', positionSec: 15 }));
      assert.equal(undo.style['display'], 'none');
      assert.equal(el._els?.skipStatus?.textContent, 'Restored Intro');
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('honors persisted skipMode auto/manual changes and auto-skips once per segment per item', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, skipMode: 'manual' });
    const { el, root, dispatched } = mountPlayingPlayer();
    try {
      el._skipSegments = [
        { label: 'Intro', startSec: 10, endSec: 30 },
        { label: 'Recap', startSec: 40, endSec: 50 },
      ];
      const video = asMock(el._els?.video);
      const modeButton = asMock(root.querySelector('#btn-skip-mode'));
      assert.equal(el.autoSkipIntros, false);
      assert.equal(el.skipMode, 'manual');
      assert.equal(modeButton.textContent, 'Skip: Manual');

      video.currentTime = 15;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 15);
      assert.equal(el._state.activeSkipSegment?.label, 'Intro');

      updatePlayerPreferences({ skipMode: 'auto' });
      assert.equal(el.autoSkipIntros, true);
      assert.equal(el.skipMode, 'auto');
      assert.equal(modeButton.textContent, 'Skip: Auto');
      assert.equal(modeButton.getAttribute('aria-pressed'), 'true');
      assert.ok(hasEvent(dispatched, 'sbc-skip-mode-change', { skipMode: 'auto', autoSkipIntros: true }));

      video.currentTime = 15;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 30);
      assert.ok(hasEvent(dispatched, 'sbc-auto-skip', { segmentType: 'intro', trigger: 'auto' }));
      assert.equal(el._els?.skipStatus?.textContent, 'Skipped Intro');

      video.currentTime = 15;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 15, 'rewinding into an already auto-skipped segment must not loop-skip');
      assert.equal(dispatched.filter((e) => e.type === 'sbc-auto-skip').length, 1);

      modeButton.click();
      assert.equal(getPlayerPreferences().skipMode, 'manual');
      assert.equal(el.autoSkipIntros, false);
      assert.equal(modeButton.textContent, 'Skip: Manual');
      video.currentTime = 42;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 42);
      assert.equal(el._state.activeSkipSegment?.label, 'Recap');

      modeButton.click();
      assert.equal(getPlayerPreferences().skipMode, 'auto');
      video.currentTime = 42;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 50);
      assert.equal(dispatched.filter((e) => e.type === 'sbc-auto-skip').length, 2);
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('handles boundaries, overlapping ranges, zero-length/malformed entries, and auto-skip chaining', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, skipMode: 'auto' });
    const { el } = mountPlayingPlayer();
    try {
      Reflect.set(el, '_skipSegments', [
        { label: 'Zero', startSec: 5, endSec: 5 },
        { label: 'BadNaN', startSec: Number.NaN, endSec: 9 },
        { label: 'BadReversed', startSec: 20, endSec: 12 },
        { label: 'Intro', startSec: 10, endSec: 20 },
        { label: 'Recap', startSec: 15, endSec: 25 },
      ]);
      const video = asMock(el._els?.video);
      video.currentTime = 5;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 5);
      assert.equal(el._state.activeSkipSegment, null);

      video.currentTime = 10;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 20);
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 25);
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 25);
      assert.equal(el._state.activeSkipSegment, null);
      assert.equal(el._skipSegments.length, 5);

      const normalizedActive = el._state.activeSkipSegment;
      assert.equal(normalizedActive, null);
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('resets one-shot skip and undo state on item changes and cleans up subscriptions on disconnect', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, skipMode: 'auto' });
    const mounted = mountPlayingPlayer();
    const { el, dispatched } = mounted;
    try {
      el._skipSegments = [{ label: 'Intro', startSec: 10, endSec: 30 }];
      const video = asMock(el._els?.video);
      video.currentTime = 15;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 30);
      assert.equal(hasEvent(dispatched, 'sbc-auto-skip'), true);
      assert.equal(el._lastSkip?.segment.label, 'Intro');

      el.playerState = { item: { id: 'ep-2', title: 'Episode 2' } };
      assert.equal(el._state.activeSkipSegment, null);
      assert.equal(el._lastSkip, null);
      video.currentTime = 15;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 30, 'new item resets per-item skip guard');
      assert.equal(dispatched.filter((e) => e.type === 'sbc-auto-skip').length, 2);

      el.stop();
      assert.equal(el._skipSegments.length, 0);
      assert.equal(el._lastSkip, null);
      assert.equal(el._skipStatusText, '');
      assert.equal(el._state.activeSkipSegment, null);

      const countBefore = dispatched.length;
      el.disconnectedCallback();
      updatePlayerPreferences({ skipMode: 'manual' });
      assert.equal(el.autoSkipIntros, true, 'disconnected player must not react to later preference changes');
      assert.equal(dispatched.length, countBefore);
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('hands off skipped outro to upNext state/ended contract without silent play-next and supports undo', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, skipMode: 'manual', autoplayNext: false });
    const { el, root, dispatched } = mountPlayingPlayer();
    try {
      el._skipSegments = [{ label: 'Outro', startSec: 100, endSec: 120 }];
      const video = asMock(el._els?.video);
      video.currentTime = 105;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(asMock(root.querySelector('#btn-skip')).textContent, 'Skip Outro');
      asMock(root.querySelector('#btn-skip')).click();

      assert.equal(video.currentTime, 120);
      assert.equal(el._state.status, 'ended');
      assert.equal(el._state.activeSkipSegment, null);
      assert.ok(hasEvent(dispatched, 'sbc-skip-outro', { segmentType: 'outro', trigger: 'manual', autoplayNext: false }));
      const outro = dispatched.find((e) => e.type === 'sbc-skip-outro');
      assert.equal((outro?.detail['upNextItem'] as { id?: string } | undefined)?.id, 'ep-2');
      assert.ok(hasEvent(dispatched, 'sbc-player-ended', { reason: 'skip-outro', autoplayNext: false }));
      assert.equal(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.PLAY_NEXT }), false);

      asMock(root.querySelector('#btn-undo-skip')).click();
      assert.equal(video.currentTime, 105);
      assert.equal(el._state.status, 'playing');

      el.autoplayNext = true;
      el.autoSkipIntros = true;
      video.currentTime = 101;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.equal(video.currentTime, 120);
      assert.equal(el._state.status, 'ended');
      assert.ok(hasEvent(dispatched, 'sbc-auto-skip', { segmentType: 'outro', trigger: 'auto' }));
      assert.ok(hasEvent(dispatched, 'sbc-skip-outro', { segmentType: 'outro', trigger: 'auto', autoplayNext: true }));
      assert.ok(hasEvent(dispatched, 'sbc-player-ended', { reason: 'skip-outro', autoplayNext: true }));
      assert.equal(hasEvent(dispatched, 'sbc-player-action', { command: PLAYER_COMMAND.PLAY_NEXT }), false);
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });

  it('supports keyboard skip/undo shortcuts and exposes visible skip controls in the remote control row', () => {
    updatePlayerPreferences({ ...DEFAULT_PLAYER_PREFERENCES, skipMode: 'manual' });
    const { el, dispatched } = mountPlayingPlayer();
    try {
      el._skipSegments = [{ label: 'Recap', startSec: 10, endSec: 20 }];
      const video = asMock(el._els?.video);
      video.currentTime = 12;
      video.dispatchEvent({ type: 'timeupdate' });
      assert.ok(el._els);
      const row = getPlayerControlRow(el._els);
      assert.ok(row.some((node) => Object.is(node, el._els?.btnSkip)));
      assert.ok(row.some((node) => Object.is(node, el._els?.btnSkipMode)));

      const toasts: string[] = [];
      assert.equal(handlePlayerShortcutKey(el, el._els, (m) => toasts.push(m), 's', 'DIV', null), true);
      assert.equal(video.currentTime, 20);
      assert.ok(hasEvent(dispatched, 'sbc-skip-segment', { segmentType: 'recap', trigger: 'manual' }));
      assert.ok(getPlayerControlRow(el._els).some((node) => Object.is(node, el._els?.btnUndoSkip)));

      assert.equal(handlePlayerShortcutKey(el, el._els, (m) => toasts.push(m), 'u', 'DIV', null), true);
      assert.equal(video.currentTime, 12);
      assert.ok(hasEvent(dispatched, 'sbc-skip-undo', { segmentType: 'recap' }));
      assert.deepEqual(toasts, ['Skipped', 'Undid skip']);
    } finally {
      el.disconnectedCallback();
      updatePlayerPreferences(DEFAULT_PLAYER_PREFERENCES);
    }
  });
});
