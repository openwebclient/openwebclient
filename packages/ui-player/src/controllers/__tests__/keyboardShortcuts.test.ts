import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import {
  adjustPlayerVolume,
  getPlayerControlRow,
  handlePlayerShortcutKey,
  seekPlayerBy,
} from '#player/controllers/keyboardShortcuts';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { mountComponent } from '#test-harness';

describe('keyboardShortcuts', () => {
  it('computes visible controls, adjusts volume, seeks, and handles shortcut keys', () => {
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const els = el._els;
    const toasts: string[] = [];
    Reflect.set(els.video, 'duration', 100);
    els.video.currentTime = 20;
    Reflect.set(els.video, 'src', 'https://cdn.example.com/movie.mp4');
    el._state = { ...el._state, durationSec: 100, subtitleTracks: ['off', 'en-US'], subtitleTrack: 'off' };

    const row = getPlayerControlRow(els);
    assert.ok(row.length > 0);

    adjustPlayerVolume(els, (m) => toasts.push(m), -0.5);
    assert.equal(els.video.volume, 0.5);
    assert.equal(toasts.at(-1), 'Volume 50%');

    seekPlayerBy(el, els, (m) => toasts.push(m), 10);
    assert.equal(els.video.currentTime, 30);
    assert.equal(toasts.at(-1), '+10s');

    assert.equal(handlePlayerShortcutKey(el, els, (m) => toasts.push(m), 'c', 'DIV', null), true);
    assert.equal(el._state.subtitleTrack, 'en-US');
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['command'] === PLAYER_COMMAND.SET_SUBTITLE));

    assert.equal(handlePlayerShortcutKey(el, els, (m) => toasts.push(m), '5', 'DIV', null), true);
    assert.equal(els.video.currentTime, 50);
    assert.equal(handlePlayerShortcutKey(el, els, (m) => toasts.push(m), 'z', 'DIV', null), false);
    el.disconnectedCallback();
  });
});
