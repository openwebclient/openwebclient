import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PLAYER_COMMAND } from '@openwebclient/data-types/player';
import { SbcVideoPlayer } from '@openwebclient/ui-player/SbcVideoPlayer';
import { MockElement, mountComponent } from '#test-harness';

function asMockElement(node: unknown): MockElement {
  assert.ok(node instanceof MockElement);
  return node;
}

describe('bindControlEvents', () => {
  it('should map live DVR scrubber bounds to the Shaka seekRange, preview scrubs, clamp out-of-range seeks, and commit on change/seeked', () => {
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const els = el._els;
    const video = asMockElement(els.video);
    const scrubber = asMockElement(els.scrubber);
    const scrubPreview = asMockElement(els.scrubPreview);
    const overlay = asMockElement(els.loadingOverlay);
    const label = asMockElement(els.loadingLabel);
    Reflect.set(video, 'src', 'https://live.example.com/master.m3u8');
    Reflect.set(video, 'currentTime', 42140);
    Reflect.set(el, '_driver', {
      getQos: () => ({}),
      getActiveAdapter: () => ({ isLive: () => true, getSeekRange: () => ({ start: 42000, end: 42150 }) }),
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack: () => true,
      requestPictureInPicture: async () => false,
      destroy() {},
    });
    el._state = { ...el._state, isLive: true, status: 'playing' };
    Reflect.set(el, '_bif', {
      getFrameAt: () => ({ index: 1, timestampSec: 42150, length: 4, bytes: new Uint8Array([0xff, 0xd8]) }),
    });
    video.dispatchEvent({ type: 'timeupdate' });

    assert.equal(el._state.seekableStartSec, 42000);
    assert.equal(el._state.liveEdgeSec, 42150);
    assert.equal(Reflect.get(scrubber, 'min'), '42000');
    assert.equal(Reflect.get(scrubber, 'max'), '42150');
    assert.equal(Reflect.get(scrubber, 'step'), 'any', 'live scrubber must not quantize away fractional seek bounds');
    assert.equal(scrubber.value, '42140');
    assert.equal(scrubber.disabled, false);

    scrubber.value = '42500';
    scrubber.dispatchEvent({ type: 'input' });
    assert.equal(scrubber.value, '42150', 'live scrub preview clamps past the live edge');
    assert.equal(video.currentTime, 42140, 'scrub input previews without hammering MSE seeking');
    assert.equal(el._state.positionSec, 42150);
    assert.equal(el._state.loadingState, 'seeking');
    assert.equal(overlay.style['display'], 'flex');
    assert.equal(label.textContent, 'Seeking…');
    assert.equal(scrubPreview.style['display'], 'block');

    video.dispatchEvent({ type: 'canplay' });
    assert.equal(el._state.loadingState, 'seeking', 'background canplay must not hide Seeking while scrubbing');

    scrubber.dispatchEvent({ type: 'change' });
    assert.equal(video.currentTime, 42150);
    assert.equal(scrubPreview.style['display'], 'none');
    const seekActions = dispatched.filter((e) => e.type === 'sbc-player-action' && e.detail['command'] === PLAYER_COMMAND.SEEK);
    assert.equal(seekActions.at(-1)?.detail['positionSec'], 42150);

    scrubber.value = '1000';
    scrubber.dispatchEvent({ type: 'change' });
    assert.equal(video.currentTime, 42000, 'live scrub clamps before the DVR window start');

    video.dispatchEvent({ type: 'seeked' });
    assert.equal(el._state.loadingState, 'idle');
    assert.equal(overlay.style['display'], 'none');
  });

  it('should keep pure-live no-DVR scrubs at the playhead and clear seeking feedback without a seeked event', () => {
    const { el } = mountComponent(SbcVideoPlayer);
    assert.ok(el._els);
    const video = asMockElement(el._els.video);
    const scrubber = asMockElement(el._els.scrubber);
    const overlay = asMockElement(el._els.loadingOverlay);
    Reflect.set(video, 'src', 'https://live.example.com/no-dvr.m3u8');
    video.currentTime = 12.5;
    Reflect.set(el, '_driver', {
      getQos: () => ({}),
      getActiveAdapter: () => null,
      setRate() {},
      selectAudioTrack() {},
      selectTextTrack() {},
      requestPictureInPicture: async () => false,
      destroy() {},
    });
    el._state = { ...el._state, isLive: true, status: 'playing', positionSec: 12.5 };

    scrubber.value = '80';
    scrubber.dispatchEvent({ type: 'input' });
    assert.equal(video.currentTime, 12.5, 'live scrub must not jump past an unknown seekable window');
    assert.equal(overlay.style['display'], 'flex');

    scrubber.dispatchEvent({ type: 'change' });
    assert.equal(video.currentTime, 12.5);
    assert.equal(el._state.positionSec, 12.5);
    assert.equal(el._state.loadingState, 'idle', 'no-op clamp must not strand the Seeking overlay');
    assert.equal(overlay.style['display'], 'none');
  });

  it('should handle transport buttons, scrubber trickplay preview, volume, tracks, PiP, fullscreen, and keyboard shortcuts', () => {
    const { el, dispatched } = mountComponent(SbcVideoPlayer);
    const els = el._els;
    assert.ok(els);
    const calls: Array<[string, ...unknown[]]> = [];
    Reflect.set(el, '_driver', {
      setRate: (r: number) => calls.push(['rate', r]),
      selectAudioTrack: (a: string) => calls.push(['audio', a]),
      selectTextTrack: (s: string) => calls.push(['sub', s]),
      requestPictureInPicture: async () => { calls.push(['pip']); return true; },
      getQos: () => ({ bitrateKbps: 3200 }),
      destroy() {},
    });
    Reflect.set(el, '_bif', {
      getFrameAt: () => ({ index: 1, timestampSec: 10, length: 4, bytes: new Uint8Array([0xff, 0xd8]) }),
    });
    el._state = { ...el._state, durationSec: 200, liveEdgeSec: 195, isLive: true };
    const video = asMockElement(els.video);
    const stage = asMockElement(els.stage);
    const scrubber = asMockElement(els.scrubber);
    const scrubPreview = asMockElement(els.scrubPreview);
    const btnMute = asMockElement(els.btnMute);
    const volSlider = asMockElement(els.volSlider);
    const selRate = asMockElement(els.selRate);
    const selAudio = asMockElement(els.selAudio);
    const selSub = asMockElement(els.selSub);
    const btnPip = asMockElement(els.btnPip);
    const btnFs = asMockElement(els.btnFs);

    Reflect.set(video, 'src', 'https://cdn.example.com/v.mp4');
    video.currentTime = 25;
    Reflect.set(stage, 'requestFullscreen', async () => { calls.push(['fs']); });

    const btnPlay = stage.querySelector('button[data-cmd="toggle-play"]');
    const btnBack = stage.querySelector('button[data-cmd="seek-back"]');
    const btnFwd = stage.querySelector('button[data-cmd="seek-forward"]');
    const btnLive = stage.querySelector('button[data-cmd="jump-live"]');

    btnPlay?.click();
    assert.equal(video.paused, false);
    btnPlay?.click();
    assert.equal(video.paused, true);

    btnBack?.click();
    assert.equal(video.currentTime, 15);
    btnFwd?.click();
    assert.equal(video.currentTime, 25);
    btnLive?.click();
    assert.equal(video.currentTime, 195);

    scrubber.value = '40';
    scrubber.dispatchEvent({ type: 'input' });
    assert.equal(video.currentTime, 195, 'scrubbing input previews without hammering the live MSE seek pipeline');
    assert.equal(el._state.positionSec, 40);
    assert.equal(el._state.loadingState, 'seeking');
    assert.equal(scrubPreview.style['display'], 'block');
    scrubber.dispatchEvent({ type: 'change' });
    assert.equal(video.currentTime, 40);
    assert.equal(scrubPreview.style['display'], 'none');
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['command'] === PLAYER_COMMAND.SEEK && e.detail['positionSec'] === 40));

    el._state = { ...el._state, status: 'ad-break' };
    scrubber.value = '100';
    scrubber.dispatchEvent({ type: 'input' });
    assert.equal(video.currentTime, 40);

    btnMute.click();
    assert.equal(Reflect.get(video, 'muted'), true);
    assert.equal(btnMute.textContent, 'Unmute');
    volSlider.value = '0.6';
    volSlider.dispatchEvent({ type: 'input' });
    assert.equal(Reflect.get(video, 'muted'), false);
    assert.equal(btnMute.textContent, 'Mute');

    selRate.value = '1.5';
    selRate.dispatchEvent({ type: 'change' });
    selAudio.value = 'ja-JP';
    selAudio.dispatchEvent({ type: 'change' });
    selSub.value = 'en-US';
    selSub.dispatchEvent({ type: 'change' });
    btnPip.click();
    btnFs.click();

    stage.dispatchEvent({ type: 'keydown', key: 'k' });
    stage.dispatchEvent({ type: 'keydown', key: 'm' });
    stage.dispatchEvent({ type: 'keydown', key: 'f' });

    assert.ok(calls.some(([c, v]) => c === 'rate' && v === 1.5));
    assert.ok(calls.some(([c, v]) => c === 'audio' && v === 'ja-JP'));
    assert.ok(calls.some(([c, v]) => c === 'sub' && v === 'en-US'));
    assert.ok(calls.some(([c]) => c === 'pip'));
    assert.ok(calls.some(([c]) => c === 'fs'));
    assert.ok(dispatched.some((e) => e.type === 'sbc-player-action' && e.detail['command'] === PLAYER_COMMAND.SEEK));
    el.disconnectedCallback();
  });
});
