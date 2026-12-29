import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createClientRouter, createEventBus, createReactiveStore } from '@openwebclient/core';
import { createDeviceContext } from '@openwebclient/platform';
import { createPlaybackEngine } from '@openwebclient/media-core';
import type { SbcContentDetails, SbcHero } from '@openwebclient/ui-catalog';
import type { SbcLiveTvGuide } from '@openwebclient/ui-player-chrome';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { asDomDouble } from '#test-harness';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { SAMPLE_ITEMS, type WorkbenchSampleItem } from '../../features/catalog/index.ts';
import { createActionFeedback, selectPlayerState } from '../../shared/index.ts';
import { syncPlayerDeepLink } from '../playerDeepLink.ts';
import { createWorkbenchActions } from '../workbenchActions.ts';
import { resolveWorkbenchRoute } from '../routes.ts';

const createBootHarness = (pathname: string) => {
  const statusEl = asDomDouble<HTMLElement>({ textContent: '', setAttribute() {} });
  const feedback = createActionFeedback({ statusEl });
  const eventBus = createEventBus();
  const store = createReactiveStore({ eventBus });
  const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
  const player = createPlaybackEngine({ deviceContext, eventBus, store });
  const router = createClientRouter({
    eventBus,
    routes: WORKBENCH_ROUTES,
    runtimeGlobal: { location: { protocol: 'https:', pathname, search: '' } },
  });

  let activeItems: ReadonlyArray<WorkbenchSampleItem> = SAMPLE_ITEMS;
  let activePlayingItem: WorkbenchSampleItem | null = null;
  let streamLoaded = false;
  const loadMediaCalls: Array<Record<string, unknown>> = [];

  const mountedPlayer = asDomDouble<SbcVideoPlayer>({
    loadMedia: async (opts: Record<string, unknown>) => {
      loadMediaCalls.push(opts);
      return { activeEngine: 'shaka', streamUrl: opts['streamUrl'], adapter: null };
    },
  });

  const actions = createWorkbenchActions({
    router,
    store,
    eventBus,
    feedback,
    els: {
      heroEl: asDomDouble<SbcHero>({ busyAction: null }),
      detailsEl: asDomDouble<SbcContentDetails>({ busyAction: null, busyEpisodeId: null, selectSeason: () => false }),
      libraryDetailsEl: asDomDouble<SbcContentDetails>({ selectSeason: () => false }),
      liveTvGuideEl: asDomDouble<SbcLiveTvGuide>({ busyChannelId: null }),
      playerHeadingEl: asDomDouble<HTMLElement>({ focus() {} }),
    },
    getDeviceContext: () => deviceContext,
    getActiveItems: () => activeItems,
    setActiveItems: (items) => { activeItems = items; },
    setActiveBackend: () => {},
    setActivePlayingItem: (item) => { activePlayingItem = item; },
    getPlayer: () => player,
    setStreamLoaded: (loaded) => { streamLoaded = loaded; },
    ensurePlayerMounted: () => mountedPlayer,
    renderState: () => {},
    syncDevTools: () => {},
  });

  return {
    router,
    player,
    actions,
    loadMediaCalls,
    getState: () => ({ activeItems, activePlayingItem, streamLoaded }),
  };
};

describe('workbench/playerDeepLink', () => {
  it('triggers playback on direct boot at /player/scifi-007 without a prior Home click', async () => {
    const scifi = SAMPLE_ITEMS.find((item) => item.id === 'scifi-007');
    assert.ok(scifi, 'Expected scifi-007 in SAMPLE_ITEMS');

    const harness = createBootHarness('/player/scifi-007');
    harness.router.start();
    await harness.actions.applyBackendFlavor('jellyfin');
    // applyBackendFlavor preloads catalog[0]; deep-link sync must override and start scifi-007.
    const stateBefore = harness.getState();
    await syncPlayerDeepLink({
      path: harness.router.getCurrent().path,
      activeItems: stateBefore.activeItems,
      activePlayingItem: stateBefore.activePlayingItem,
      streamLoaded: stateBefore.streamLoaded,
      playItem: harness.actions.playItem,
    });

    const stateAfter = harness.getState();
    assert.equal(stateAfter.activePlayingItem?.id, 'scifi-007');
    assert.equal(selectPlayerState(harness.player).item?.id, 'scifi-007');
    assert.equal(stateAfter.streamLoaded, true);
    assert.equal(harness.loadMediaCalls.length, 1);
    assert.equal(harness.loadMediaCalls[0]?.['streamUrl'], scifi.streamUrl);
    assert.equal(harness.loadMediaCalls[0]?.['autoplay'], true);
  });

  it('restores playback start time when booted at /player/scifi-007?t=120', async () => {
    const harness = createBootHarness('/player/scifi-007?t=120');
    harness.router.start();
    await harness.actions.applyBackendFlavor('jellyfin');

    const stateBefore = harness.getState();
    await syncPlayerDeepLink({
      path: harness.router.getCurrent().path,
      search: '?t=120',
      activeItems: stateBefore.activeItems,
      activePlayingItem: stateBefore.activePlayingItem,
      streamLoaded: stateBefore.streamLoaded,
      playItem: harness.actions.playItem,
    });

    assert.equal(harness.getState().activePlayingItem?.id, 'scifi-007');
    assert.equal(selectPlayerState(harness.player).positionSec, 120);
  });

  it('triggers live playback on direct boot at /player/ch-102 without synthetic subtitles', async () => {
    const harness = createBootHarness('/player/ch-102');
    harness.router.start();
    await harness.actions.applyBackendFlavor('jellyfin');

    const stateBefore = harness.getState();
    const ch102 = stateBefore.activeItems.find((item) => item.id === 'ch-102');
    assert.ok(ch102, 'Expected ch-102 in jellyfin activeItems');

    await syncPlayerDeepLink({
      path: harness.router.getCurrent().path,
      activeItems: stateBefore.activeItems,
      activePlayingItem: stateBefore.activePlayingItem,
      streamLoaded: stateBefore.streamLoaded,
      playItem: harness.actions.playItem,
    });

    const stateAfter = harness.getState();
    assert.equal(stateAfter.activePlayingItem?.id, 'ch-102');
    assert.equal(selectPlayerState(harness.player).item?.id, 'ch-102');
    assert.equal(stateAfter.streamLoaded, true);
    assert.equal(harness.loadMediaCalls.length, 1);
    assert.equal(harness.loadMediaCalls[0]?.['streamUrl'], ch102.streamUrl);
    assert.equal(harness.loadMediaCalls[0]?.['autoplay'], true);
    assert.equal(harness.loadMediaCalls[0]?.['subtitlesText'], null);
  });

  it('gracefully skips unknown /player/missing, already-loaded streams, and nested non-player deep links', async () => {
    const scifi = SAMPLE_ITEMS.find((item) => item.id === 'scifi-007');
    assert.ok(scifi);

    const harness = createBootHarness('/player/missing');
    harness.router.start();
    await harness.actions.applyBackendFlavor('jellyfin');

    const stateBefore = harness.getState();
    const missingResult = syncPlayerDeepLink({
      path: harness.router.getCurrent().path,
      activeItems: stateBefore.activeItems,
      activePlayingItem: stateBefore.activePlayingItem,
      streamLoaded: stateBefore.streamLoaded,
      playItem: harness.actions.playItem,
    });
    assert.equal(missingResult, null);
    assert.equal(harness.loadMediaCalls.length, 0);
    assert.equal(harness.getState().streamLoaded, false);

    let calls = 0;
    const playItem = async (): Promise<void> => { calls += 1; };
    assert.equal(
      syncPlayerDeepLink({ path: '/player/scifi-007', activeItems: SAMPLE_ITEMS, activePlayingItem: scifi, streamLoaded: true, playItem }),
      null,
    );
    assert.equal(
      syncPlayerDeepLink({ path: '/details/scifi-007', activeItems: SAMPLE_ITEMS, activePlayingItem: null, streamLoaded: false, playItem }),
      null,
    );
    assert.equal(
      syncPlayerDeepLink({ path: '/library/sci-fi', activeItems: SAMPLE_ITEMS, activePlayingItem: null, streamLoaded: false, playItem }),
      null,
    );
    assert.equal(
      syncPlayerDeepLink({ path: '/player', activeItems: SAMPLE_ITEMS, activePlayingItem: null, streamLoaded: false, playItem }),
      null,
    );
    assert.equal(calls, 0);
    assert.equal(resolveWorkbenchRoute('/details/scifi-007').matched.view, 'details');
    assert.equal(resolveWorkbenchRoute('/library/sci-fi').matched.view, 'library');
  });

  it('triggers episode playback on direct boot at /player/ep-201 with series metadata and upNext ep-202', async () => {
    const series = SAMPLE_ITEMS.find((item) => item.id === 'series-002');
    const sintel = SAMPLE_ITEMS[0];
    assert.ok(series && sintel);

    const harness = createBootHarness('/player/ep-201');
    harness.router.start();
    await harness.actions.applyBackendFlavor('jellyfin');

    const stateBefore = harness.getState();
    await syncPlayerDeepLink({
      path: harness.router.getCurrent().path,
      activeItems: stateBefore.activeItems,
      activePlayingItem: stateBefore.activePlayingItem,
      streamLoaded: stateBefore.streamLoaded,
      playItem: harness.actions.playItem,
    });

    const stateAfter = harness.getState();
    assert.equal(stateAfter.activePlayingItem?.id, 'ep-201');
    assert.equal(selectPlayerState(harness.player).item?.id, 'ep-201');
    assert.equal(selectPlayerState(harness.player).upNextItem?.['id'], 'ep-202');
    assert.equal(stateAfter.streamLoaded, true);
    assert.equal(harness.loadMediaCalls.length, 1);
    assert.equal(harness.loadMediaCalls[0]?.['streamUrl'], series.streamUrl);
    assert.notEqual(harness.loadMediaCalls[0]?.['streamUrl'], sintel.streamUrl);
  });
});
