import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { syncPlayerAudioUi, unmutePlayerAudio } from '../playerAudioSync.ts';

const createAudioFixture = (muted: boolean, volume = 1) => {
  const attrs = new Map<string, string>();
  const video = { muted, volume };
  const btnMute = {
    textContent: 'Mute',
    setAttribute(name: string, val: string) { attrs.set(name, val); },
    getAttribute(name: string) { return attrs.get(name) ?? null; },
  };
  const volSlider = { value: '1' };
  const btnUnmuteOverlay = { hidden: true, style: { display: 'none' } };
  return { video, els: { btnMute, volSlider, btnUnmuteOverlay } };
};

describe('playerAudioSync', () => {
  it('shows unmute overlay and syncs #btn-mute when autoplay falls back to muted', () => {
    const { video, els } = createAudioFixture(true, 0.8);
    const host = { _autoplayMuted: true };

    syncPlayerAudioUi(host, video, els);
    assert.equal(els.btnMute.textContent, 'Unmute');
    assert.equal(els.btnMute.getAttribute('data-muted'), 'true');
    assert.equal(els.volSlider.value, '0');
    assert.equal(els.btnUnmuteOverlay?.hidden, false);
    assert.equal(els.btnUnmuteOverlay?.style.display, 'inline-flex');
  });

  it('unmutes video, clears _autoplayMuted, and hides the overlay on unmutePlayerAudio', () => {
    const { video, els } = createAudioFixture(true, 0);
    const host = { _autoplayMuted: true };
    syncPlayerAudioUi(host, video, els);

    unmutePlayerAudio(host, video, els);
    assert.equal(video.muted, false);
    assert.equal(video.volume, 1);
    assert.equal(host._autoplayMuted, false);
    assert.equal(els.btnMute.textContent, 'Mute');
    assert.equal(els.btnMute.getAttribute('data-muted'), 'false');
    assert.equal(els.volSlider.value, '1');
    assert.equal(els.btnUnmuteOverlay?.hidden, true);
    assert.equal(els.btnUnmuteOverlay?.style.display, 'none');
  });
});
