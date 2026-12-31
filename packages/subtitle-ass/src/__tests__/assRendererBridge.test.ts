import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  applySubtitleDelayOffset,
  buildExternalPlayerUrl,
  createAssRendererBridge,
  createAssSubtitleRenderer,
  mergeDualSubtitleCues,
  normalizeMediaSegments,
} from '#src/assRendererBridge';

describe('assRendererBridge & Jellyfin media segment helpers', () => {
  it('handles WASM libass rendering, delay offset sync, dual subtitle merge, media segments, and external player URLs', () => {
    let syncedSec = -1;
    let resized = 0;
    let disposed = 0;
    const ass = createAssSubtitleRenderer({
      factory: () => ({
        setTrack() {},
        setCurrentTime(sec) { syncedSec = sec; },
        resize() { resized += 1; },
        dispose() { disposed += 1; },
      }),
    });
    assert.equal(ass.backend, 'wasm-libass');
    assert.equal(ass.loadAssTrack('[Script Info]\nTitle: Demo'), true);
    ass.setDelayOffsetMs(500);
    ass.syncTime(10);
    assert.equal(syncedSec, 10.5);
    ass.resize?.();
    assert.equal(resized, 1);
    ass.destroy();
    ass.destroy();
    assert.equal(disposed, 1);
    assert.equal(ass.isDisposed?.(), true);
    assert.equal(ass.loadAssTrack('[Script Info]\nTitle: AfterDestroy'), false);

    const shifted = applySubtitleDelayOffset([{ id: 'cue-1', startSec: 5, endSec: 8, text: 'Hi' }], -1000);
    assert.equal(shifted[0]?.startSec, 4);
    assert.equal(mergeDualSubtitleCues('English', '日本語'), 'English\n日本語');

    const segs = normalizeMediaSegments([
      { Type: 'Intro', StartTicks: 150_000_000, EndTicks: 1_050_000_000 },
      { Type: 'Outro', StartTicks: Number.NaN, EndTicks: 2_000_000_000 },
    ]);
    assert.deepEqual(segs, [{ label: 'Skip Intro', startSec: 15, endSec: 105 }]);
    assert.equal(buildExternalPlayerUrl('vlc', ' https://cdn/a.m3u8 '), 'vlc://https://cdn/a.m3u8');
    assert.equal(buildExternalPlayerUrl('mpv', 'https://cdn/a.m3u8'), 'mpv://https://cdn/a.m3u8');
    assert.match(buildExternalPlayerUrl('infuse', 'https://cdn/a.m3u8'), /^infuse:\/\/x-callback-url\/play\?url=/);
  });

  it('supports rapid track switching, reclaim(), NaN time guards, and factory error recovery', () => {
    let created = 0;
    let disposed = 0;
    let synced = 0;
    const bridge = createAssRendererBridge({
      factory: (content) => {
        created += 1;
        if (content.includes('THROW')) throw new Error('bad ass');
        return {
          setTrack() {},
          setCurrentTime() { synced += 1; },
          dispose() { disposed += 1; },
        };
      },
    });

    for (let i = 0; i < 20; i += 1) {
      assert.equal(bridge.loadAssTrack(`[Script Info]\nTitle: Track ${i}`), true);
    }
    assert.equal(created, 20);
    assert.equal(disposed, 19);

    bridge.syncTime(Number.NaN);
    bridge.syncTime(Number.POSITIVE_INFINITY);
    assert.equal(synced, 0);

    bridge.setDelayOffsetMs(99_999);
    assert.equal(bridge.getDelayOffsetMs(), 30_000);
    bridge.setDelayOffsetMs(Number.NaN);
    assert.equal(bridge.getDelayOffsetMs(), 0);

    bridge.reclaim?.();
    assert.equal(disposed, 20);
    assert.equal(bridge.isDisposed?.(), false);

    assert.equal(bridge.loadAssTrack('THROW'), false);
    assert.equal(bridge.loadAssTrack('[Script Info]\nTitle: Recovered'), true);
    bridge.destroy();
    assert.equal(disposed, 21);
  });
});
