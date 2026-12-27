import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applySubtitleDelayOffset,
  buildExternalPlayerUrl,
  createAssSubtitleRenderer,
  mergeDualSubtitleCues,
  normalizeMediaSegments,
} from '#src/jellyfin/assRendererBridge';

describe('assRendererBridge & Jellyfin media segment helpers', () => {
  it('handles WASM libass rendering, delay offset sync, dual subtitle merge, media segments, and external player URLs', () => {
    let syncedSec = -1;
    let disposed = false;
    const ass = createAssSubtitleRenderer({
      factory: () => ({
        setTrack() {},
        setCurrentTime(sec) { syncedSec = sec; },
        dispose() { disposed = true; },
      }),
    });
    assert.equal(ass.backend, 'wasm-libass');
    assert.equal(ass.loadAssTrack('[Script Info]\nTitle: Demo'), true);
    ass.setDelayOffsetMs(500);
    ass.syncTime(10);
    assert.equal(syncedSec, 10.5);
    ass.destroy();
    assert.equal(disposed, true);

    const shifted = applySubtitleDelayOffset([{ id: 'cue-1', startSec: 5, endSec: 8, text: 'Hi' }], -1000);
    assert.equal(shifted[0]?.startSec, 4);
    assert.equal(mergeDualSubtitleCues('English', '日本語'), 'English\n日本語');

    const segs = normalizeMediaSegments([{ Type: 'Intro', StartTicks: 150_000_000, EndTicks: 1_050_000_000 }]);
    assert.deepEqual(segs, [{ label: 'Skip Intro', startSec: 15, endSec: 105 }]);
    assert.equal(buildExternalPlayerUrl('vlc', 'https://cdn/a.m3u8'), 'vlc://https://cdn/a.m3u8');
  });
});
