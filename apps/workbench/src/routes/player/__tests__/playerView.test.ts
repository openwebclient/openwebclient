import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { MockElement, asDomDouble } from '#test-harness';
import { SAMPLE_ITEMS } from '#workbench-sample-items';
import { renderPlayerView } from '../playerView.ts';
import { createViewTestContext } from '../../../__fixtures__/viewTestContext.ts';

class TestPlayerNode extends MockElement {
  id = '';
  className = '';
  appendChild(child: MockElement): MockElement {
    this.children.push(child);
    return child;
  }
}

const createPlayerHost = () => {
  const heading = asDomDouble<HTMLElement>({ textContent: '' });
  const sub = asDomDouble<HTMLElement>({ textContent: '' });
  const header = new TestPlayerNode('div');
  header.className = 'player-header';
  header.querySelector = (sel: string) => (sel === '#player-heading' ? asDomDouble<MockElement>(heading) : asDomDouble<MockElement>(sub));
  const host = new TestPlayerNode('section');
  host.querySelector = (sel: string) => {
    if (sel === '.player-header') return header;
    return host.children.find((c) => (c instanceof TestPlayerNode ? `#${c.id}` === sel : false)) ?? null;
  };
  host.children.push(header);
  return { viewHost: asDomDouble<HTMLElement>(host), heading, sub };
};

describe('workbench/views/playerView', () => {
  it('completes player tour step, mounts player, merges state, and updates heading/subtitle', () => {
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestPlayerNode(tag), getElementById: () => null });
    try {
      const item = SAMPLE_ITEMS[0];
      assert.ok(item);
      const completed: string[] = [];
      const mountedPlayer = asDomDouble<SbcVideoPlayer>({
        playerState: {
          status: 'idle', positionSec: 0, durationSec: 0, audioTracks: [], subtitleTracks: [],
          activeAudioTrack: '', activeSubtitleTrack: 'off', playbackRate: 1, volume: 1, muted: false,
          title: '', error: null, itemId: null, upNextItem: null, skipSegments: [], activeSkipSegment: null,
        },
      });
      const { viewHost, heading, sub } = createPlayerHost();

      renderPlayerView(
        createViewTestContext({
          view: 'player',
          route: `/player/${item.id}`,
          params: { id: item.id },
          viewHost,
          activePlayingItem: item,
          guidedTour: {
            completeStep: (id) => { completed.push(id); return true; },
            dismiss() {},
            reopen() {},
            getState: () => ({ completedSteps: ['player'], completedCount: 1, totalCount: 3, dismissed: false, allDone: false }),
          },
          ensurePlayerMounted: () => mountedPlayer,
        }),
      );

      assert.deepEqual(completed, ['player']);
      assert.equal(heading.textContent, item.title);
      assert.ok(sub.textContent?.includes(item.streamFormat.toUpperCase()));
      assert.equal(mountedPlayer.playerState.status, 'buffering');
      assert.equal(mountedPlayer.playerState.loadingState, 'loading');
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });

  it('resolves nested episode /player/ep-201 over preloaded activePlayingItem and avoids infinite loading on unknown ids', () => {
    const prevDoc: unknown = Reflect.get(globalThis, 'document');
    Reflect.set(globalThis, 'document', { createElement: (tag: string) => new TestPlayerNode(tag), getElementById: () => null });
    try {
      const sintel = SAMPLE_ITEMS[0];
      assert.ok(sintel);
      const createMounted = () =>
        asDomDouble<SbcVideoPlayer>({
          playerState: {
            status: 'idle', loadingState: 'idle', positionSec: 0, durationSec: 0, audioTracks: [], subtitleTracks: [],
            activeAudioTrack: '', activeSubtitleTrack: 'off', playbackRate: 1, volume: 1, muted: false,
            title: '', error: null, itemId: null, upNextItem: null, skipSegments: [], activeSkipSegment: null,
          },
        });

      const epMounted = createMounted();
      const { viewHost: epHost, heading: epHeading } = createPlayerHost();
      renderPlayerView(
        createViewTestContext({
          view: 'player',
          route: '/player/ep-201',
          params: { id: 'ep-201' },
          viewHost: epHost,
          activeItems: SAMPLE_ITEMS,
          activePlayingItem: sintel,
          streamLoaded: false,
          ensurePlayerMounted: () => epMounted,
        }),
      );

      assert.match(epHeading.textContent ?? '', /Fleischer/);
      assert.match(epHeading.textContent ?? '', /Mad Scientist/);
      assert.ok(!epHeading.textContent?.includes('Sintel'));
      assert.equal(epMounted.playerState.loadingState, 'loading');

      const missingMounted = createMounted();
      const { viewHost: missingHost } = createPlayerHost();
      renderPlayerView(
        createViewTestContext({
          view: 'player',
          route: '/player/missing-episode',
          params: { id: 'missing-episode' },
          viewHost: missingHost,
          activeItems: SAMPLE_ITEMS,
          activePlayingItem: null,
          streamLoaded: false,
          ensurePlayerMounted: () => missingMounted,
        }),
      );
      assert.notEqual(missingMounted.playerState.loadingState, 'loading');
    } finally {
      if (prevDoc === undefined) Reflect.deleteProperty(globalThis, 'document');
      else Reflect.set(globalThis, 'document', prevDoc);
    }
  });
});
