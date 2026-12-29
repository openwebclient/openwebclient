import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createClientRouter,
  createDeviceContext,
  createEventBus,
  createPlaybackEngine,
  createReactiveStore,
  type SbcContentDetails,
  type SbcHero,
  type SbcLiveTvGuide,
  type SbcVideoPlayer,
} from '#src/index.js';
import { asDomDouble } from '#test-harness';
import { WORKBENCH_ROUTES } from '#workbench-routes';
import { SAMPLE_ITEMS, type WorkbenchSampleItem } from '../../features/catalog/index.ts';
import { createWorkbenchActionFeedback, selectPlayerState } from '../../shared/index.ts';
import { syncPlayerDeepLink } from '../playerDeepLink.ts';
import { createWorkbenchActions } from '../workbenchActions.ts';

describe('workbench/playerDeepLink', () => {
  it('triggers playback on direct boot at /player/scifi-007 without a prior Home click', async () => {
    const scifi = SAMPLE_ITEMS.find((item) => item.id === 'scifi-007');
    assert.ok(scifi, 'Expected scifi-007 in SAMPLE_ITEMS');

    const statusEl = asDomDouble<HTMLElement>({ textContent: '', setAttribute() {} });
    const feedback = createWorkbenchActionFeedback({ statusEl });
    const eventBus = createEventBus();
    const store = createReactiveStore({ eventBus });
    const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
    const player = createPlaybackEngine({ deviceContext, eventBus, store });
    const router = createClientRouter({
      eventBus,
      routes: WORKBENCH_ROUTES,
      runtimeGlobal: { location: { protocol: 'https:', pathname: '/player/scifi-007', search: '' } },
    });

    let activeItems: ReadonlyArray<WorkbenchSampleItem> = SAMPLE_ITEMS;
    let activePlayingItem: WorkbenchSampleItem | null = null;
    const getActivePlayingItem = (): WorkbenchSampleItem | null => activePlayingItem;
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

    router.start();
    await actions.applyBackendFlavor('jellyfin');
    // applyBackendFlavor preloads catalog[0]; deep-link sync must override and start scifi-007.
    await syncPlayerDeepLink({
      path: router.getCurrent().path,
      activeItems,
      activePlayingItem: getActivePlayingItem(),
      streamLoaded,
      playItem: actions.playItem,
    });

    assert.equal(getActivePlayingItem()?.id, 'scifi-007');
    assert.equal(selectPlayerState(player).item?.id, 'scifi-007');
    assert.equal(streamLoaded, true);
    assert.equal(loadMediaCalls.length, 1);
    assert.equal(loadMediaCalls[0]?.['streamUrl'], scifi.streamUrl);
    assert.equal(loadMediaCalls[0]?.['autoplay'], true);
  });

  it('skips redundant playItem when stream is already loaded for the target item, and ignores non-player or unknown routes', async () => {
    const scifi = SAMPLE_ITEMS.find((item) => item.id === 'scifi-007');
    assert.ok(scifi);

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
      syncPlayerDeepLink({ path: '/player', activeItems: SAMPLE_ITEMS, activePlayingItem: null, streamLoaded: false, playItem }),
      null,
    );
    assert.equal(
      syncPlayerDeepLink({ path: '/player/missing-999', activeItems: SAMPLE_ITEMS, activePlayingItem: null, streamLoaded: false, playItem }),
      null,
    );
    assert.equal(calls, 0);
  });
});
