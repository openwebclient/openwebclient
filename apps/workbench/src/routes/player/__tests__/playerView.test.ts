import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SbcVideoPlayer } from '#src/index.js';
import { asDomDouble } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderPlayerView } from '../playerView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

describe('workbench/views/playerView', () => {
  it('completes player tour step, mounts player, merges state, and updates heading/subtitle', () => {
    const item = SAMPLE_ITEMS[0];
    assert.ok(item);
    const completed: string[] = [];
    const mountedPlayer = asDomDouble<SbcVideoPlayer>({
      playerState: {
        status: 'idle',
        positionSec: 0,
        durationSec: 0,
        audioTracks: [],
        subtitleTracks: [],
        activeAudioTrack: '',
        activeSubtitleTrack: 'off',
        playbackRate: 1,
        volume: 1,
        muted: false,
        title: '',
        error: null,
        itemId: null,
        upNextItem: null,
        skipSegments: [],
        activeSkipSegment: null,
      },
    });
    const playerHeadingEl = asDomDouble<HTMLElement>({ textContent: '' });
    const playerSubEl = asDomDouble<HTMLElement>({ textContent: '' });

    renderPlayerView(
      createViewTestContext({
        route: `/player/${item.id}`,
        params: { id: item.id },
        activePlayingItem: item,
        guidedTour: {
          completeStep: (id) => {
            completed.push(id);
            return true;
          },
          dismiss() {},
          reopen() {},
          getState: () => ({ completedSteps: ['player'], completedCount: 1, totalCount: 3, dismissed: false, allDone: false }),
        },
        ensurePlayerMounted: () => mountedPlayer,
        els: { playerHeadingEl, playerSubEl },
      }),
    );

    assert.deepEqual(completed, ['player']);
    assert.equal(playerHeadingEl.textContent, item.title);
    assert.ok(playerSubEl.textContent?.includes(item.streamFormat.toUpperCase()));
    assert.equal(mountedPlayer.playerState.status, 'buffering');
    assert.equal(mountedPlayer.playerState.loadingState, 'loading');
  });
});
