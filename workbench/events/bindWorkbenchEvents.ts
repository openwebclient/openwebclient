import {
  getEventDetailRecord,
  isObjectLike,
  readRecordBoolean,
  readRecordString,
  type ClientRouter,
  type ClientState,
  type PlaybackEngine,
  type ReactiveStore,
} from '#src/index.js';
import { dispatchWorkbenchPlayerAction } from '../playerCommands.ts';
import type { WorkbenchSampleItem } from '../sampleItems.ts';
import { selectPlayerUpNext } from '../selectors/storeSelectors.ts';
import {
  asSampleItem,
  bindEpisodeAndLiveEvents,
  bindFilterAndWindowEvents,
  parsePlayerActionDetail,
} from './workbenchEventHelpers.ts';

/** Dependencies injected into `bindWorkbenchEvents` to wire DOM and CustomElement events cleanly. */
export interface BindWorkbenchEventsOptions {
  router: ClientRouter;
  store: ReactiveStore<ClientState>;
  getPlayer: () => PlaybackEngine;
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  getStreamLoaded: () => boolean;
  setSearchQuery: (q: string) => void;
  openDetails: (item: WorkbenchSampleItem) => void;
  playItem: (item: WorkbenchSampleItem) => Promise<void>;
  onUtilityAction: (action: string) => void;
  onSelectCategory: (category: string) => void;
  onSelectScale?: (scale: number) => void;
  onSelectComic: (comicId: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onPageHide: () => void;
  renderState: () => void;
  browseFilters: HTMLElement | null;
  browseScale?: HTMLElement | null;
  comicPicker: HTMLElement | null;
}

/** Wires all workbench CustomElement, category filter, comic picker, keyboard, and page-lifecycle listeners. */
export function bindWorkbenchEvents(opts: BindWorkbenchEventsOptions): void {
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
    if (action === 'play') await opts.playItem(item);
    else if (action === 'details') opts.openDetails(item);
    else if (action === 'watchlist') {
      opts.store.dispatch('WATCHLIST/TOGGLE', item);
      opts.store.dispatch('NOTIFICATION/PUSH', { message: `Updated My List: ${item.title}` });
      opts.renderState();
    }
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
    const firstCol = Array.isArray(colItems) && isObjectLike(colItems[0]) ? readRecordString(colItems[0], 'id') : undefined;

    const targetId = readRecordString(rawItem, 'id');
    const match = opts.getActiveItems().find((entry) => entry.id === targetId || (firstCol && entry.id === firstCol));
    if (!match) return;

    const action = readRecordString(detail, 'action');
    if (action === 'play') await opts.playItem(match);
    else if (action === 'watchlist') {
      opts.store.dispatch('WATCHLIST/TOGGLE', match);
      opts.store.dispatch('NOTIFICATION/PUSH', { message: `Updated My List: ${match.title}` });
      opts.renderState();
    }
  });

  bindEpisodeAndLiveEvents({ getActiveItems: opts.getActiveItems, playItem: opts.playItem });

  document.addEventListener('sbc-search', (e) => { opts.setSearchQuery(readRecordString(getEventDetailRecord(e), 'query') ?? ''); opts.renderState(); });
  document.addEventListener('sbc-player-action', async (e) => {
    const active = opts.getActiveItems()[0];
    await dispatchWorkbenchPlayerAction(opts.getPlayer(), parsePlayerActionDetail(e), opts.getStreamLoaded, async () => { if (active) await opts.playItem(active); });
    opts.renderState();
  });
  document.addEventListener('sbc-player-ended', async (e) => {
    const detail = getEventDetailRecord(e);
    if (!readRecordBoolean(detail, 'autoplayNext') || readRecordBoolean(detail, 'isLive')) return;
    const upNext = selectPlayerUpNext(opts.getPlayer());
    if (upNext) await opts.playItem(upNext);
  });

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
}
