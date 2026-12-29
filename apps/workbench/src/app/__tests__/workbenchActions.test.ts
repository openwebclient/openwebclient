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
import { SAMPLE_ITEMS, type WorkbenchBackendSnapshot, type WorkbenchSampleItem } from '../../features/catalog/index.ts';
import { createActionFeedback, selectNotifications } from '../../shared/index.ts';
import { createWorkbenchActions } from '../workbenchActions.ts';

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => { resolve = res; });
  return { promise, resolve };
}

function createHarness(loadMedia: (opts: Record<string, unknown>) => Promise<unknown>) {
  const statusAttrs = new Map<string, string>();
  const statusEl = asDomDouble<HTMLElement>({
    textContent: '',
    setAttribute(key: string, value: string) { statusAttrs.set(key, value); },
  });
  const feedback = createActionFeedback({ statusEl });
  const eventBus = createEventBus();
  const store = createReactiveStore({ eventBus });
  const deviceContext = createDeviceContext({ targetId: 'desktop-web' });
  const player = createPlaybackEngine({ deviceContext, eventBus, store });
  const router = createClientRouter({
    eventBus,
    routes: WORKBENCH_ROUTES,
    runtimeGlobal: { location: { protocol: 'https:', pathname: '/details/series-002', search: '' } },
  });

  let activeItems: ReadonlyArray<WorkbenchSampleItem> = SAMPLE_ITEMS;
  let activeBackend: WorkbenchBackendSnapshot | null = null;
  let streamLoaded = false;
  let renders = 0;
  let syncs = 0;
  let focusedHeading = 0;

  const heroEl = asDomDouble<SbcHero>({ busyAction: null });
  const detailsEl = asDomDouble<SbcContentDetails>({
    busyAction: null,
    busyEpisodeId: null,
    selectSeason() { return true; },
  });
  const libraryDetailsEl = asDomDouble<SbcContentDetails>({ selectSeason() { return false; } });
  const liveTvGuideEl = asDomDouble<SbcLiveTvGuide>({ busyChannelId: null });
  const playerHeadingEl = asDomDouble<HTMLElement>({ focus() { focusedHeading += 1; } });
  const mountedPlayer = asDomDouble<SbcVideoPlayer>({
    loadMedia: (opts: Record<string, unknown>) => loadMedia(opts),
  });

  const actions = createWorkbenchActions({
    router,
    store,
    eventBus,
    feedback,
    els: { heroEl, detailsEl, libraryDetailsEl, liveTvGuideEl, playerHeadingEl },
    getDeviceContext: () => deviceContext,
    getActiveItems: () => activeItems,
    setActiveItems: (items) => { activeItems = items; },
    setActiveBackend: (backend) => { activeBackend = backend; },
    setActivePlayingItem: () => {},
    getPlayer: () => player,
    setStreamLoaded: (loaded) => { streamLoaded = loaded; },
    ensurePlayerMounted: () => mountedPlayer,
    renderState: () => { renders += 1; },
    syncDevTools: () => { syncs += 1; },
  });

  return {
    actions, feedback, statusEl, statusAttrs, store, router, player, heroEl, detailsEl, liveTvGuideEl,
    get offers() { return { activeBackend, streamLoaded, renders, syncs, focusedHeading }; },
  };
}

describe('workbench/workbenchActions', () => {
  it('shows immediate play busy state, blocks double-fire, and settles with toast and player heading focus', async () => {
    const loadDeferred = deferred<unknown>();
    let loadCalls = 0;
    const harness = createHarness(async () => {
      loadCalls += 1;
      return loadDeferred.promise;
    });
    const item = SAMPLE_ITEMS[0];
    assert.ok(item);

    const pending = harness.actions.playItem(item, 'details');
    assert.equal(harness.detailsEl.busyAction, 'play');
    assert.equal(harness.feedback.getSnapshot().busy, true);
    assert.match(harness.statusEl.textContent ?? '', /^Loading /);
    assert.equal(harness.statusAttrs.get('aria-busy'), 'true');

    // Second activation while busy is ignored (guarded double-fire).
    await harness.actions.playItem(item, 'details');
    assert.equal(loadCalls, 1);

    loadDeferred.resolve({ activeEngine: 'shaka', streamUrl: item.streamUrl, adapter: null });
    await pending;

    assert.equal(harness.detailsEl.busyAction, null);
    assert.equal(harness.feedback.getSnapshot().busy, false);
    assert.match(harness.statusEl.textContent ?? '', /^Now playing: .* · .* · run #1 · \d+ms$/);
    assert.equal(harness.statusAttrs.get('aria-busy'), 'false');
    assert.equal(harness.offers.focusedHeading, 1);
    assert.ok(selectNotifications(harness.store).some((n) => String(n['message']).startsWith('Now playing:')));
  });

  it('reports playback failure truthfully and clears busy state', async () => {
    const harness = createHarness(async () => null);
    const item = SAMPLE_ITEMS[0];
    assert.ok(item);
    await harness.actions.playItem(item, 'hero');
    assert.equal(harness.heroEl.busyAction, null);
    assert.equal(harness.statusAttrs.get('data-state'), 'error');
    assert.match(harness.statusEl.textContent ?? '', /^Playback failed:/);
    assert.ok(selectNotifications(harness.store).some((n) => String(n['message']).startsWith('Playback failed:')));
  });

  it('sets component busy state for episode and live-tv sources while loading', async () => {
    const episodeDeferred = deferred<unknown>();
    const episodeHarness = createHarness(async () => episodeDeferred.promise);
    const series = SAMPLE_ITEMS.find((entry) => entry.kind.includes('SERIES')) ?? SAMPLE_ITEMS[0];
    assert.ok(series);
    const episodePending = episodeHarness.actions.playItem({ ...series, id: 'ep-201' }, 'details-episode');
    assert.equal(episodeHarness.detailsEl.busyEpisodeId, 'ep-201');
    episodeDeferred.resolve({ activeEngine: 'shaka', streamUrl: series.streamUrl, adapter: null });
    await episodePending;
    assert.equal(episodeHarness.detailsEl.busyEpisodeId, null);

    const liveDeferred = deferred<unknown>();
    const liveHarness = createHarness(async () => liveDeferred.promise);
    const liveItem = SAMPLE_ITEMS.find((entry) => entry.isLive) ?? { ...series, id: 'live-test', isLive: true };
    const livePending = liveHarness.actions.playItem(liveItem, 'live-tv');
    assert.equal(liveHarness.liveTvGuideEl.busyChannelId, liveItem.id);
    assert.match(liveHarness.statusEl.textContent ?? '', /^Tuning /);
    liveDeferred.resolve({ activeEngine: 'shaka', streamUrl: liveItem.streamUrl, adapter: null });
    await livePending;
    assert.equal(liveHarness.liveTvGuideEl.busyChannelId, null);
    assert.match(liveHarness.statusEl.textContent ?? '', /^Now tuned to:/);
  });

  it('downloads to the in-memory list with pending/settled feedback and removes with truthful status', async () => {
    const harness = createHarness(async () => null);
    const item = SAMPLE_ITEMS[0];
    assert.ok(item);

    const pending = harness.actions.downloadItem(item, 'details');
    assert.equal(harness.detailsEl.busyAction, 'download');
    assert.match(harness.statusEl.textContent ?? '', /^Queueing offline download:/);
    await pending;
    assert.equal(harness.detailsEl.busyAction, null);
    assert.equal(harness.actions.getDownloads().length, 1);
    assert.match(harness.statusEl.textContent ?? '', /^Offline download ready: .* · 1 saved · .* · run #1 · \d+ms$/);
    assert.ok(selectNotifications(harness.store).some((n) => String(n['message']).startsWith('Offline download ready:')));

    harness.actions.removeDownload(item.id);
    assert.equal(harness.actions.getDownloads().length, 0);
    assert.match(harness.statusEl.textContent ?? '', /^Removed download:/);
    harness.actions.removeDownload('missing-id');
    assert.equal(harness.statusAttrs.get('data-state'), 'error');
  });

  it('selects season state per item and announces the active season title', () => {
    const harness = createHarness(async () => null);
    const series = SAMPLE_ITEMS.find((entry) => entry.id === 'series-002');
    assert.ok(series);
    harness.actions.selectSeason(series.id, 's-201');
    assert.equal(harness.actions.getActiveSeasonId(series.id), 's-201');
    assert.match(harness.statusEl.textContent ?? '', /^Showing season: Golden Age Shorts/);
  });

  it('switches backend with pending devtools state, double-fire guard, and settled toast', async () => {
    const harness = createHarness(async () => null);
    const pending = harness.actions.applyBackendFlavor('ott', true);
    assert.equal(harness.actions.getPendingBackendFlavor(), 'ott');
    assert.equal(harness.feedback.getSnapshot().busy, true);
    assert.match(harness.statusEl.textContent ?? '', /^Switching source: Streaming OTT…$/);
    assert.ok(harness.offers.syncs >= 1, 'devtools sync paints pending source button');
    void harness.actions.applyBackendFlavor('ott', true);
    await pending;
    assert.equal(harness.actions.getPendingBackendFlavor(), null);
    assert.equal(harness.offers.activeBackend?.flavor, 'ott');
    assert.match(harness.statusEl.textContent ?? '', /^Switched source:/);
    assert.ok(selectNotifications(harness.store).some((n) => String(n['message']).startsWith('Switched source:')));
  });
});
