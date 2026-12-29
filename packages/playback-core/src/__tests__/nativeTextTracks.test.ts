import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resetVideoElementPipeline, selectNativeVideoTextTrack } from '#playback-core/nativeTextTracks';

describe('nativeTextTracks', () => {
  it('selects matching native TextTrack by language prefix and resets video element pipeline cleanly', () => {
    const removedCues: unknown[] = [];
    const tracks = [
      { kind: 'subtitles', language: 'en', label: 'English', mode: 'disabled', cues: [{ id: 1 }], removeCue: (c: unknown) => removedCues.push(c) },
      { kind: 'captions', language: 'es', label: 'Spanish', mode: 'disabled' },
    ];
    let paused = false;
    let loaded = false;
    let removedSrc = false;
    const video = {
      src: 'https://cdn/v.mp4',
      currentTime: 0,
      duration: 100,
      playbackRate: 1,
      textTracks: tracks,
      pause: () => { paused = true; },
      load: () => { loaded = true; },
      removeAttribute: (name: string) => { if (name === 'src') removedSrc = true; },
    };

    selectNativeVideoTextTrack(video, 'en-US');
    assert.equal(tracks[0]?.mode, 'showing');
    assert.equal(tracks[1]?.mode, 'disabled');

    resetVideoElementPipeline(video);
    assert.equal(tracks[0]?.mode, 'disabled');
    assert.equal(removedCues.length, 1);
    assert.equal(paused, true);
    assert.equal(loaded, true);
    assert.equal(removedSrc, true);
    assert.equal(video.src, '');
  });
});
