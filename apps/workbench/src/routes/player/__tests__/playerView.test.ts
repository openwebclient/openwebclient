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

  it('resolves nested episode /player/ep-201 over preloaded activePlayingItem and avoids infinite loading on unknown ids', () => {
    const sintel = SAMPLE_ITEMS[0];
    assert.ok(sintel);

    const createMounted = () =>
      asDomDouble<SbcVideoPlayer>({
        playerState: {
          status: 'idle',
          loadingState: 'idle',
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

    const epMounted = createMounted();
    const epHeading = asDomDouble<HTMLElement>({ textContent: '' });
    const epSub = asDomDouble<HTMLElement>({ textContent: '' });
    renderPlayerView(
      createViewTestContext({
        route: '/player/ep-201',
        params: { id: 'ep-201' },
        activeItems: SAMPLE_ITEMS,
        activePlayingItem: sintel,
        streamLoaded: false,
        ensurePlayerMounted: () => epMounted,
        els: { playerHeadingEl: epHeading, playerSubEl: epSub },
      }),
    );

    assert.match(epHeading.textContent ?? '', /Fleischer/);
    assert.match(epHeading.textContent ?? '', /Mad Scientist/);
    assert.ok(!epHeading.textContent?.includes('Sintel'));
    assert.equal(epMounted.playerState.loadingState, 'loading');

    const missingMounted = createMounted();
    renderPlayerView(
      createViewTestContext({
        route: '/player/missing-episode',
        params: { id: 'missing-episode' },
        activeItems: SAMPLE_ITEMS,
        activePlayingItem: null,
        streamLoaded: false,
        ensurePlayerMounted: () => missingMounted,
      }),
    );
    assert.notEqual(missingMounted.playerState.loadingState, 'loading');
  });
});
