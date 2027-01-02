import type { ResolvedPlaybackInfoLike } from '@openwebclient/app-kit/player';
import { STORE_ACTIONS } from '@openwebclient/core';
import type { ClientRouter } from '@build-once-spa/client-router';
import type { ClientState, EventBus, ReactiveStore } from '@openwebclient/core';
import type { DeviceContext } from '@openwebclient/platform';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { SbcContentDetails, SbcHero } from '@openwebclient/ui-catalog';
import { SIDE_NAV_EVENT } from '@openwebclient/ui-kit';
import { getEventDetailRecord, isObjectLike, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { bindPlayerEvents } from '../../features/player/index.ts';
import { createToggleWatchlist } from '../../features/watchlist/index.ts';
import {
  createActionFeedback, isWorkbenchUtilityAction,
  type DownloadItemSource, type PlayItemSource, type ActionFeedbackController,
  type ResolvePlaybackStreamOptions, type WorkbenchSampleItem, type WorkbenchUtilityAction,
} from '../../shared/index.ts';
import { bindDetailsActionEvent } from './workbenchDetailsEvent.ts';
import { bindErrorRecoveryEvent } from './workbenchErrorRecovery.ts';
import { bindEpisodeAndLiveEvents, bindFilterAndWindowEvents, parseSampleItem } from './workbenchEventHelpers.ts';

/** Dependencies injected into `bindWorkbenchEvents` to wire DOM and CustomElement events cleanly. */
export interface BindWorkbenchEventsOptions {
  router: ClientRouter;
  store: ReactiveStore<ClientState>;
  getPlayer: () => PlaybackEngine;
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  getActivePlayingItem?: () => WorkbenchSampleItem | null;
  getStreamLoaded: () => boolean;
  setSearchQuery: (q: string) => void;
  openDetails: (item: WorkbenchSampleItem) => void;
  playItem: (item: WorkbenchSampleItem, source?: PlayItemSource) => Promise<void>;
  downloadItem: (item: WorkbenchSampleItem, source?: DownloadItemSource) => Promise<void>;
  removeDownload: (itemId: string) => void;
  onSelectSeason: (itemId: string, seasonId: string) => void;
  onUtilityAction: (action: WorkbenchUtilityAction) => void;
  onToggleAccountMenu?: () => void;
  onDisconnectSession?: () => void;
  onSelectCategory: (category: string) => void;
  onSelectScale?: (scale: number) => void;
  onSelectComic: (comicId: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  renderState: () => void;
  feedback?: ActionFeedbackController;
  heroEl?: SbcHero | null;
  detailsEl?: SbcContentDetails | null;
  getPlayerEl?: () => SbcVideoPlayer | null;
  browseFilters: HTMLElement | null;
  browseScale?: HTMLElement | null;
  comicPicker: HTMLElement | null;
  resolvePlaybackStream?: (item: WorkbenchSampleItem, options?: ResolvePlaybackStreamOptions) => Promise<ResolvedPlaybackInfoLike | null>;
  getDeviceContext?: () => Pick<DeviceContext, 'playbackProfile'> | null;
  eventBus?: EventBus;
}

/** Wires all workbench CustomElement, category filter, comic picker, and keyboard listeners; returns a disposer. */
export const bindWorkbenchEvents = (opts: BindWorkbenchEventsOptions): (() => void) => {
  const feedback = opts.feedback ?? createActionFeedback();
  const toggleWatchlist = createToggleWatchlist({
    store: opts.store, feedback,
    heroEl: opts.heroEl ?? null,
    detailsEl: opts.detailsEl ?? null,
    renderState: opts.renderState,
  });

  const disposers: Array<() => void> = [];
  const listenDoc = (type: string, fn: EventListener): void => {
    document.addEventListener(type, fn);
    disposers.push(() => document.removeEventListener(type, fn));
  };

  listenDoc(SIDE_NAV_EVENT.NAVIGATE, (e) => {
    opts.router.navigate(readRecordString(getEventDetailRecord(e), 'path') || '/');
  });

  listenDoc(SIDE_NAV_EVENT.NAV_UTILITY, (e) => {
    const action = readRecordString(getEventDetailRecord(e), 'action');
    if (isWorkbenchUtilityAction(action)) opts.onUtilityAction(action);
  });
  listenDoc(SIDE_NAV_EVENT.PROFILE_MENU_TOGGLE, () => { opts.onToggleAccountMenu?.(); });

  listenDoc('sbc-hero-action', async (e) => {
    const detail = getEventDetailRecord(e);
    const item = parseSampleItem(detail?.['item']);
    if (!item) return;
    const action = readRecordString(detail, 'action');
    if (action === 'play') await opts.playItem(item, 'hero');
    else if (action === 'details') opts.openDetails(item);
    else if (action === 'watchlist') await toggleWatchlist(item, 'hero');
  });

  listenDoc('sbc-select-item', (e) => {
    const item = parseSampleItem(getEventDetailRecord(e)?.['item']);
    if (item) opts.openDetails(item);
  });

  disposers.push(bindDetailsActionEvent({
    router: opts.router, renderState: opts.renderState, getActiveItems: opts.getActiveItems,
    playItem: opts.playItem, toggleWatchlist, downloadItem: opts.downloadItem,
  }));

  listenDoc('sbc-select-season', (e) => {
    const detail = getEventDetailRecord(e), rawItem = detail?.['item'];
    const itemId = isObjectLike(rawItem) ? readRecordString(rawItem, 'id') : undefined, seasonId = readRecordString(detail, 'seasonId');
    if (itemId && seasonId) opts.onSelectSeason(itemId, seasonId);
  });

  listenDoc('sbc-download-action', (e) => {
    const detail = getEventDetailRecord(e);
    const itemId = readRecordString(detail, 'itemId');
    if (readRecordString(detail, 'action') === 'remove' && itemId) opts.removeDownload(itemId);
  });

  disposers.push(bindEpisodeAndLiveEvents({ router: opts.router, renderState: opts.renderState, getActiveItems: opts.getActiveItems, playItem: opts.playItem }));
  disposers.push(bindPlayerEvents({
    store: opts.store, feedback, getPlayer: opts.getPlayer, getPlayerEl: opts.getPlayerEl ?? (() => null),
    getActiveItems: opts.getActiveItems, getActivePlayingItem: opts.getActivePlayingItem ?? (() => null),
    getStreamLoaded: opts.getStreamLoaded, playItem: opts.playItem, downloadItem: opts.downloadItem, renderState: opts.renderState,
    ...(opts.resolvePlaybackStream ? { resolvePlaybackStream: opts.resolvePlaybackStream } : {}),
    ...(opts.getDeviceContext ? { getDeviceContext: opts.getDeviceContext } : {}),
    ...(opts.eventBus ? { eventBus: opts.eventBus } : {}),
  }));

  listenDoc('sbc-search', (e) => { opts.setSearchQuery(readRecordString(getEventDetailRecord(e), 'query') ?? ''); opts.renderState(); });

  listenDoc('sbc-setting-change', (e) => {
    const detail = getEventDetailRecord(e);
    const key = readRecordString(detail, 'key');
    if (key) opts.store.dispatch(STORE_ACTIONS.SETTINGS_UPDATE, { [key]: detail?.['value'] });
    opts.renderState();
  });

  listenDoc('sbc-dismiss-notification', (e) => {
    const id = readRecordString(getEventDetailRecord(e), 'id');
    if (id) opts.store.dispatch(STORE_ACTIONS.NOTIFICATION_DISMISS, id);
    opts.renderState();
  });

  disposers.push(bindErrorRecoveryEvent({ router: opts.router, ...(opts.onDisconnectSession ? { onDisconnectSession: opts.onDisconnectSession } : {}) }));
  disposers.push(bindFilterAndWindowEvents({
    browseFilters: opts.browseFilters, browseScale: opts.browseScale, comicPicker: opts.comicPicker,
    onSelectCategory: opts.onSelectCategory, onSelectScale: opts.onSelectScale, onSelectComic: opts.onSelectComic,
    onKeyDown: opts.onKeyDown, router: opts.router, renderState: opts.renderState,
  }));

  return () => {
    for (const dispose of disposers) dispose();
  };
};
