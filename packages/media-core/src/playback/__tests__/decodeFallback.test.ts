import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import { createPlaybackEngine } from '#src/playback/createPlaybackEngine';

describe('DirectPlay startup MEDIA_ERR_DECODE fallback (#328)', () => {
  it('falls back from DirectPlay to Transcode once on MEDIA_ERR_DECODE, then errors with cleanup when cap is reached', () => {
    const eventBus = createEventBus();
    const engine = createPlaybackEngine({ eventBus, maxDirectPlayFallbacks: 1 });
    const events: Array<{ name: string; payload: Record<string, unknown> }> = [];
    eventBus.on('playback:transcode-fallback', (p) => events.push({ name: 'fallback', payload: p as Record<string, unknown> }));
    eventBus.on('playback:error', (p) => events.push({ name: 'error', payload: p as Record<string, unknown> }));

    engine.load(
      { id: 'mov-8858', title: 'Corrupt Frame MP4', durationSec: 120 },
      { playbackInfo: { playMethod: 'DirectPlay', streamUrl: 'https://jf.local/videos/mov-8858/stream.mp4' } },
    );

    const fallbackState = engine.reportMediaError?.({
      code: 3,
      message: 'MEDIA_ERR_DECODE',
      isStartup: true,
      transcodeUrl: 'https://jf.local/videos/mov-8858/master.m3u8?TranscodeReasons=VideoCodecNotSupported',
    });
    assert.equal(fallbackState?.playMethod, 'Transcode');
    assert.equal(fallbackState?.status, 'playing');
    assert.equal(events[0]?.name, 'fallback');

    const terminalState = engine.reportMediaError?.({ code: 3, message: 'MEDIA_ERR_DECODE', isStartup: true });
    assert.equal(terminalState?.status, 'error');
    assert.equal(events[1]?.name, 'error');
    assert.equal(events[1]?.payload['cleanupRequired'], true);
    assert.equal(events[1]?.payload['stoppedItemId'], 'mov-8858');
  });
});
