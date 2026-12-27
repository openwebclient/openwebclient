import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_PLAYER_STATE, DEFAULT_SUBTITLE_DIAGNOSTICS } from '@openwebclient/ui-player/constants';
import { readNativeTrackCaption, scheduleSubtitleUnavailableReset } from '@openwebclient/ui-player/sync/captionHelpers';
import { asDomDouble, MockElement } from '#test-harness';

describe('captionHelpers', () => {
  it('reads active cues from native TextTrackList and arms/clears unavailable reset timers', () => {
    const fakeTracks = asDomDouble<TextTrackList>([
      { language: 'ja', mode: 'disabled', activeCues: [] },
      { language: 'en-US', mode: 'showing', activeCues: [{ text: 'Hello native' }] },
    ]);
    assert.deepEqual(readNativeTrackCaption(fakeTracks, 'en'), {
      text: 'Hello native',
      hasShowingNative: true,
    });
    assert.deepEqual(readNativeTrackCaption(undefined, 'en'), {
      text: '',
      hasShowingNative: false,
    });

    const host = {
      _subStatusTimer: null as ReturnType<typeof setTimeout> | null,
      _els: asDomDouble<Parameters<typeof scheduleSubtitleUnavailableReset>[0]['_els']>({
        subtitleStatus: new MockElement('div'),
      }),
      _state: { ...DEFAULT_PLAYER_STATE, subtitleTrack: 'en-US' },
      _subtitleDiag: DEFAULT_SUBTITLE_DIAGNOSTICS,
      updateTrackSelectors() {},
    };

    scheduleSubtitleUnavailableReset(host, {
      status: 'source-unavailable',
      track: 'en-US',
      message: 'No track',
      cueCount: 0,
      sourceKind: 'none',
    });
    assert.ok(host._subStatusTimer);

    scheduleSubtitleUnavailableReset(host, DEFAULT_SUBTITLE_DIAGNOSTICS);
    assert.equal(host._subStatusTimer, null);
  });
});
