import type { ClientRouter } from '@build-once-spa/client-router';
import type { ClientState, ReactiveStore } from '@openwebclient/core';
import type { PlaybackEngine } from '@openwebclient/media-core';
import type { SbcContentDetails, SbcHero } from '@openwebclient/ui-catalog';
import { getEventDetailRecord, isObjectLike, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import type { SbcVideoPlayer } from '@openwebclient/ui-player';
import { bindPlayerEvents } from '../../features/player/index.ts';
import { createToggleWatchlist } from '../../features/watchlist/index.ts';
import {
  createWorkbenchActionFeedback,
  type DownloadItemSource,
  type PlayItemSource,
  type WorkbenchActionFeedback,
  type WorkbenchSampleItem,
} from '../../shared/index.ts';
import { asSampleItem, bindEpisodeAndLiveEvents, bindFilterAndWindowEvents } from './workbenchEventHelpers.ts';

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
  onUtilityAction: (action: string) => void;
  onSelectCategory: (category: string) => void;
  onSelectScale?: (scale: number) => void;
  onSelectComic: (comicId: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onPageHide: () => void;
  renderState: () => void;
  feedback?: WorkbenchActionFeedback;
  heroEl?: SbcHero | null;
  detailsEl?: SbcContentDetails | null;
  getPlayerEl?: () => SbcVideoPlayer | null;
  browseFilters: HTMLElement | null;
  browseScale?: HTMLElement | null;
  comicPicker: HTMLElement | null;
}

/** Wires all workbench CustomElement, category filter, comic picker, keyboard, and page-lifecycle listeners. */
export const bindWorkbenchEvents = (opts: BindWorkbenchEventsOptions): void => {
  const feedback = opts.feedback ?? createWorkbenchActionFeedback();
  const toggleWatchlist = createToggleWatchlist({
    store: opts.store, feedback,
    heroEl: opts.heroEl ?? null,
    detailsEl: opts.detailsEl ?? null,
    renderState: opts.renderState,
  });

  document.addEventListener('sbc-navigate', (e) => {
    opts.router.navigate(readRecordString(getEventDetailRecord(e), 'path') || '/');
    opts.renderState();
  });

  document.addEventListener('sbc-nav-utility', (e) => {
    const action = readRecordString(getEventDetailRecord(e), 'action');
    if (action) opts.onUtilityAction(action);
  });

  document.addEventListener('sbc-hero-action', async (e) => {
    const detail = getEventDetailRecord(e);
    const item = asSampleItem(detail?.['item']);
    if (!item) return;

    const action = readRecordString(detail, 'action');
    if (action === 'play') await opts.playItem(item, 'hero');
    else if (action === 'details') opts.openDetails(item);
    else if (action === 'watchlist') await toggleWatchlist(item, 'hero');
  });

  document.addEventListener('sbc-select-item', (e) => {
    const item = asSampleItem(getEventDetailRecord(e)?.['item']);
    if (item) opts.openDetails(item);
  });

  document.addEventListener('sbc-details-action', async (e) => {
    const detail = getEventDetailRecord(e);
    const rawItem = detail?.['item'];
    if (!isObjectLike(rawItem)) return;

    const colItems: unknown = Reflect.get(rawItem, 'collectionItems');
    const firstCol = Array.isArray(colItems) && isObjectLike(colItems[0])
      ? readRecordString(colItems[0], 'id')
      : undefined;
    const targetId = readRecordString(rawItem, 'id');
    const match = opts.getActiveItems().find((entry) => entry.id === targetId || (firstCol && entry.id === firstCol));
    if (!match) return;

    const action = readRecordString(detail, 'action');
    if (action === 'play') await opts.playItem(match, 'details');
    else if (action === 'watchlist') await toggleWatchlist(match, 'details');
    else if (action === 'download') await opts.downloadItem(match, 'details');
  });

  document.addEventListener('sbc-select-season', (e) => {
    const detail = getEventDetailRecord(e);
    const rawItem = detail?.['item'];
    const itemId = isObjectLike(rawItem) ? readRecordString(rawItem, 'id') : undefined;
    const seasonId = readRecordString(detail, 'seasonId');
    if (itemId && seasonId) opts.onSelectSeason(itemId, seasonId);
  });

  document.addEventListener('sbc-download-action', (e) => {
    const detail = getEventDetailRecord(e);
    const itemId = readRecordString(detail, 'itemId');
    if (readRecordString(detail, 'action') === 'remove' && itemId) opts.removeDownload(itemId);
  });

  bindEpisodeAndLiveEvents({ getActiveItems: opts.getActiveItems, playItem: opts.playItem });
  bindPlayerEvents({
    store: opts.store, feedback, getPlayer: opts.getPlayer,
    getPlayerEl: opts.getPlayerEl ?? (() => null),
    getActiveItems: opts.getActiveItems,
    getActivePlayingItem: opts.getActivePlayingItem ?? (() => null),
    getStreamLoaded: opts.getStreamLoaded, playItem: opts.playItem, downloadItem: opts.downloadItem,
    renderState: opts.renderState,
  });

  document.addEventListener('sbc-search', (e) => { opts.setSearchQuery(readRecordString(getEventDetailRecord(e), 'query') ?? ''); opts.renderState(); });

  document.addEventListener('sbc-setting-change', (e) => {
    const detail = getEventDetailRecord(e);
    const key = readRecordString(detail, 'key');
    if (key) opts.store.dispatch('SETTINGS/UPDATE', { [key]: detail?.['value'] });
    opts.renderState();
  });

  document.addEventListener('sbc-dismiss-notification', (e) => {
    const id = readRecordString(getEventDetailRecord(e), 'id');
    if (id) opts.store.dispatch('NOTIFICATION/DISMISS', id);
    opts.renderState();
  });

  bindFilterAndWindowEvents({
    browseFilters: opts.browseFilters, browseScale: opts.browseScale, comicPicker: opts.comicPicker,
    onSelectCategory: opts.onSelectCategory, onSelectScale: opts.onSelectScale, onSelectComic: opts.onSelectComic,
    onKeyDown: opts.onKeyDown, onPageHide: opts.onPageHide, router: opts.router, renderState: opts.renderState,
  });
};
