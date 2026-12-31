import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEventBus } from '@openwebclient/core/eventBus';
import {
  MEDIA_ERROR_CODE,
  MEDIA_ERROR_NAME,
  PLAY_METHOD,
  PLAYBACK_EVENT_PREFIX,
  PLAYBACK_STATUS,
  PLAYER_EVENT,
  PLAYER_EVENT_PREFIX,
} from '@openwebclient/data-types/player';
import { createPlaybackEngine } from '#src/playback/createPlaybackEngine';

const PLAYBACK_TRANSCODE_FALLBACK_EVENT = `${PLAYBACK_EVENT_PREFIX}${PLAYER_EVENT.TRANSCODE_FALLBACK.slice(PLAYER_EVENT_PREFIX.length)}`;
const PLAYBACK_ERROR_EVENT = `${PLAYBACK_EVENT_PREFIX}${PLAYER_EVENT.ERROR.slice(PLAYER_EVENT_PREFIX.length)}`;

describe('DirectPlay startup MEDIA_ERR_DECODE fallback (#328)', () => {
  it('falls back from DirectPlay to Transcode once on MEDIA_ERR_DECODE, then errors with cleanup when cap is reached', () => {
    const eventBus = createEventBus();
    const engine = createPlaybackEngine({ eventBus, maxDirectPlayFallbacks: 1 });
    const events: Array<{ name: string; payload: Record<string, unknown> }> = [];
    eventBus.on(PLAYBACK_TRANSCODE_FALLBACK_EVENT, (p) => events.push({ name: 'fallback', payload: p as Record<string, unknown> }));
    eventBus.on(PLAYBACK_ERROR_EVENT, (p) => events.push({ name: 'error', payload: p as Record<string, unknown> }));

    engine.load(
      { id: 'mov-8858', title: 'Corrupt Frame MP4', durationSec: 120 },
      { playbackInfo: { playMethod: PLAY_METHOD.DIRECT_PLAY, streamUrl: 'https://jf.local/videos/mov-8858/stream.mp4' } },
    );

    const fallbackState = engine.reportMediaError?.({
      code: MEDIA_ERROR_CODE.DECODE,
      message: MEDIA_ERROR_NAME.DECODE,
      isStartup: true,
      transcodeUrl: 'https://jf.local/videos/mov-8858/master.m3u8?TranscodeReasons=VideoCodecNotSupported',
    });
    assert.equal(fallbackState?.playMethod, PLAY_METHOD.TRANSCODE);
    assert.equal(fallbackState?.status, PLAYBACK_STATUS.PLAYING);
    assert.equal(events[0]?.name, 'fallback');

    const terminalState = engine.reportMediaError?.({ code: MEDIA_ERROR_CODE.DECODE, message: MEDIA_ERROR_NAME.DECODE, isStartup: true });
    assert.equal(terminalState?.status, PLAYBACK_STATUS.ERROR);
    assert.equal(events[1]?.name, 'error');
    assert.equal(events[1]?.payload['cleanupRequired'], true);
    assert.equal(events[1]?.payload['stoppedItemId'], 'mov-8858');
  });
});
