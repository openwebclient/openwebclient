import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core';
import { PLAYER_EVENT } from '@openwebclient/data-types/player';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { MockElement, mountComponent } from '#test-harness';

function asMockElement(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

describe('bindVideoEvents', () => {
  it('should show Buffering/Seeking feedback on waiting/stalled/seeking/seeked and keep the LIVE pill visible', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const video = asMockElement(el._els.video);
    const overlay = asMockElement(el._els.loadingOverlay);
    const label = asMockElement(el._els.loadingLabel);
    const pill = asMockElement(el._els.pill);
    el._state = { ...el._state, isLive: true, status: 'playing' };

    video.dispatchEvent({ type: 'waiting' });
    assert.equal(el._state.loadingState, 'buffering');
    assert.equal(overlay.style['display'], 'flex');
    assert.equal(label.textContent, 'Buffering…');
    assert.equal(pill.textContent, 'LIVE');
    assert.equal(el._state.status, 'buffering');

    video.dispatchEvent({ type: 'playing' });
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(overlay.style['display'], 'none');
    assert.equal(el._state.status, 'playing');

    video.dispatchEvent({ type: 'seeking' });
    assert.equal(el._state.loadingState, 'seeking');
    assert.equal(label.textContent, 'Seeking…');
    video.dispatchEvent({ type: 'seeked' });
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(overlay.style['display'], 'none');

    video.dispatchEvent({ type: 'stalled' });
    assert.equal(el._state.loadingState, 'buffering');
    video.dispatchEvent({ type: 'error' });
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(overlay.style['display'], 'none');
    el.disconnectedCallback();
  });

  it('should update state and emit player events on loadedmetadata, timeupdate, play, pause, ended, live-ended, and error', () => {
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const video = asMockElement(el._els.video);
    el._state = { ...el._state, isLive: true, item: { id: 'ch-1', title: 'Live News' } };

    video.duration = 360;
    video.dispatchEvent({ type: 'loadedmetadata' });
    assert.equal(el._state.durationSec, 360);

    video.currentTime = 45;
    video.dispatchEvent({ type: 'timeupdate' });
    assert.equal(el._state.positionSec, 45);
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-timeupdate' && e.detail['positionSec'] === 45));

    video.dispatchEvent({ type: 'play' });
    assert.equal(el._state.status, 'playing');

    video.dispatchEvent({ type: 'pause' });
    assert.equal(el._state.status, 'paused');

    el._state = { ...el._state, status: 'ad-break' };
    video.dispatchEvent({ type: 'pause' });
    assert.equal(el._state.status, 'ad-break');

    video.dispatchEvent({ type: 'ended' });
    assert.equal(el._state.status, 'ended');
    assert.ok(dispatched.some((e) => e.type === 'sbc-live-ended' && e.detail['itemId'] === 'ch-1'));
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-ended' && e.detail['isLive'] === true));

    Reflect.set(video, 'error', { code: 3, message: 'Decode pipeline stalled' });
    video.dispatchEvent({ type: 'error' });
    assert.equal(el._errorMessage, 'Decode pipeline stalled');

    Reflect.set(video, 'error', { code: 4 });
    video.dispatchEvent({ type: 'error' });
    assert.ok(el._errorMessage.includes('code 4'));
    el.disconnectedCallback();
  });

  it('should discover live Shaka text tracks, anchor live-edge DVR sidecar cues, and surface no-CC broadcast status', async () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const video = asMockElement(el._els.video);
    const selected: string[] = [];
    let shakaTextTracks: Array<{ language?: string; originalTextId?: string }> = [];
    const eventBus = createEventBus();

    Reflect.set(el, '_driver', {
      async loadStream() {
        return {
          activeEngine: 'shaka',
          streamUrl: 'https://live.example.com/master.m3u8',
          adapter: {
            getAudioLanguages: () => ['ja', 'en-us'],
            getTextTracks: () => shakaTextTracks,
          },
        };
      },
      getQos: () => ({ startupTimeMs: 120, rebufferCount: 0, rebufferDurationMs: 0, gapJumpCount: 0, activeEngine: 'shaka' }),
      getActiveAdapter: () => null,
      setRate: () => 1,
      selectAudioTrack() {},
      selectTextTrack: (lang: string) => selected.push(lang),
      requestPictureInPicture: async () => false,
      destroy() {},
    });

    el.playerState = { isLive: true, subtitleTrack: 'en-US', item: { id: 'live-1', title: 'Live Broadcast' } };
    await el.loadMedia({
      streamUrl: 'https://live.example.com/master.m3u8',
      format: 'hls',
      eventBus,
      subtitlesText: 'WEBVTT\n\n00:00:01.000 --> 00:00:06.000\nLive relative caption cue',
    });
    video.currentTime = 42150;
    video.dispatchEvent({ type: 'timeupdate' });
    video.currentTime = 42152;
    video.dispatchEvent({ type: 'timeupdate' });
    assert.equal(el._els.caption.textContent, 'Live relative caption cue');
    assert.equal(asMockElement(el._els.caption).style['display'], 'block');

    await el.loadMedia({
      streamUrl: 'https://live.example.com/no-cc.m3u8',
      format: 'hls',
      eventBus,
    });
    assert.equal(el._state.subtitleTrack, 'off');
    assert.deepEqual(el._state.subtitleTracks, ['off']);
    assert.equal(el._els.selSub.disabled, true);
    assert.equal(asMockElement(el._els.caption).style['display'], 'none');

    el.playerState = { subtitleTrack: 'en-US' };
    assert.ok(el._els.subtitleStatus?.textContent?.includes('no embedded caption track'));
    assert.equal(asMockElement(el._els.caption).style['display'], 'none');

    shakaTextTracks = [{ language: 'und', originalTextId: 'CC1' }, { language: 'en' }];
    eventBus.emit(PLAYER_EVENT.TRACKS_CHANGED, {});
    assert.ok(el._state.subtitleTracks.includes('CC1'));
    assert.ok(el._state.subtitleTracks.includes('en'));
    assert.equal(el._els.selSub.disabled, false);
    el.playerState = { subtitleTrack: 'en' };
    assert.ok(selected.includes('en'));
    assert.equal(asMockElement(el._els.caption).style['display'], 'none');

    el.playerState = { subtitleTrack: 'off' };
    assert.equal(selected.at(-1), 'off');
    assert.equal(asMockElement(el._els.caption).style['display'], 'none');
    el.disconnectedCallback();
  });

  it('should clear buffering overlay on timeupdate and ignore spurious stalled events while readyState >= 3', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const video = asMockElement(el._els.video);
    const overlay = asMockElement(el._els.loadingOverlay);

    el._state = { ...el._state, status: 'buffering', loadingState: 'buffering', positionSec: 5 };
    Reflect.set(video, 'paused', false);
    Reflect.set(video, 'ended', false);
    Reflect.set(video, 'readyState', 4);
    video.currentTime = 6;

    video.dispatchEvent({ type: 'timeupdate' });
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(el._state.status, 'playing');
    assert.equal(overlay.style['display'], 'none');

    video.dispatchEvent({ type: 'stalled' });
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(el._state.status, 'playing');
    assert.equal(overlay.style['display'], 'none');
    el.disconnectedCallback();
  });
});
