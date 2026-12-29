import type { ClientRouter } from '@build-once-spa/client-router';
import { isReadableCatalogKind, normalizeStreamFormat } from '@openwebclient/app-kit/catalog';
import { getEventDetailRecord, isObjectLike, readRecordNumber, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import {
  readClosestDataAttr,
  type DownloadItemSource,
  type PlayItemSource,
  type WorkbenchSampleItem,
} from '../../shared/index.ts';

export { normalizeStreamFormat };
export { parsePlayerActionDetail, readClosestDataAttr } from '../../shared/index.ts';

export const asSampleItem = (value: unknown): WorkbenchSampleItem | null => {
  if (!isObjectLike(value) || typeof Reflect.get(value, 'id') !== 'string' || typeof Reflect.get(value, 'streamUrl') !== 'string') {
    return null;
  }
  const holder: object = { item: value };
  return Reflect.get(holder, 'item');
};

export const bindFilterAndWindowEvents = (opts: {
  browseFilters: HTMLElement | null;
  browseScale?: HTMLElement | null | undefined;
  comicPicker: HTMLElement | null;
  onSelectCategory: (category: string) => void;
  onSelectScale?: ((scale: number) => void) | undefined;
  onSelectComic: (comicId: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  onPageHide: () => void;
  router: ClientRouter;
  renderState: () => void;
}): void => {
  const onCategory = (e: Event): void => { const cat = readClosestDataAttr(e.target, 'button[data-category]', 'category'); if (cat) opts.onSelectCategory(cat); };
  const onScale = (e: Event): void => { const n = Number(readClosestDataAttr(e.target, 'button[data-scale]', 'scale')); if (Number.isFinite(n) && n >= 0) opts.onSelectScale?.(n); };
  const onComic = (e: Event): void => {
    const nav = readClosestDataAttr(e.target, '[data-nav-path]', 'navPath');
    if (nav) { e.preventDefault?.(); opts.router.navigate(nav); return; }
    const comic = readClosestDataAttr(e.target, 'button[data-comic]', 'comic');
    if (comic) opts.onSelectComic(comic);
  };

  opts.browseFilters?.addEventListener('click', onCategory);
  opts.browseScale?.addEventListener('click', onScale);
  opts.comicPicker?.addEventListener('click', onComic);

  if (!opts.browseFilters || !opts.browseScale || !opts.comicPicker) {
    document.addEventListener('click', (e) => {
      const el = e.target instanceof Element ? e.target : null;
      if (!el) return;
      if (!opts.browseFilters && el.closest('#browse-filters')) onCategory(e);
      if (!opts.browseScale && el.closest('#browse-scale')) onScale(e);
      if (!opts.comicPicker && el.closest('#comic-picker')) onComic(e);
    });
  }

  window.addEventListener('keydown', opts.onKeyDown);
  window.addEventListener('pagehide', opts.onPageHide);
  window.addEventListener('pageshow', () => { opts.router.resolveCurrent(); });
};

export const bindEpisodeAndLiveEvents = (opts: {
  router?: ClientRouter;
  renderState?: () => void;
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  playItem: (item: WorkbenchSampleItem, source?: PlayItemSource) => Promise<void>;
}): void => {
  document.addEventListener('sbc-select-episode', async (e) => {
    const detail = getEventDetailRecord(e);
    const rawItem = detail?.['item'];
    const targetId = isObjectLike(rawItem) ? readRecordString(rawItem, 'id') : undefined;
    const rawKind = isObjectLike(rawItem) ? readRecordString(rawItem, 'kind') : undefined;
    const ep = detail?.['episode'];
    const epId = isObjectLike(ep) ? readRecordString(ep, 'id') : undefined;

    if (isReadableCatalogKind(rawKind) && epId && opts.router) {
      opts.router.navigate(`/reader/${encodeURIComponent(epId)}`);
      return;
    }

    const match = opts.getActiveItems().find((entry) => entry.id === targetId);
    if (!match) return;

    const epUrl = isObjectLike(ep) ? readRecordString(ep, 'streamUrl') : undefined;

    if (isObjectLike(ep) && epId && epUrl) {
      await opts.playItem({
        ...match, id: epId, title: `${match.title} — ${readRecordString(ep, 'title') || epId}`, streamUrl: epUrl,
        streamFormat: normalizeStreamFormat(Reflect.get(ep, 'streamFormat') || match.streamFormat),
        durationSec: readRecordNumber(ep, 'durationSec') ?? match.durationSec,
      }, 'details-episode');
      return;
    }
    await opts.playItem(match, 'details-episode');
  });

  document.addEventListener('sbc-livetv-action', async (e) => {
    const detail = getEventDetailRecord(e);
    const streamUrl = readRecordString(detail, 'streamUrl');
    if (readRecordString(detail, 'action') !== 'tune' || !streamUrl) return;
    await opts.playItem({
      id: readRecordString(detail, 'channelId') || 'live-iptv',
      title: readRecordString(detail, 'name') || 'Live IPTV Channel',
      kind: 'LIVE IPTV', category: 'live', rating: 'NR', year: 2026, durationSec: 0, durationLabel: 'LIVE',
      isLive: true, streamUrl, streamFormat: 'hls',
      synopsis: 'Live 24/7 public IPTV HLS broadcast stream played natively via OpenClient Shaka Player.',
    }, 'live-tv');
  });
};

export const bindDetailsActionEvent = (opts: {
  router: ClientRouter;
  renderState: () => void;
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  playItem: (item: WorkbenchSampleItem, source?: PlayItemSource) => Promise<void>;
  toggleWatchlist: (item: WorkbenchSampleItem, source: 'hero' | 'details') => Promise<void>;
  downloadItem: (item: WorkbenchSampleItem, source?: DownloadItemSource) => Promise<void>;
}): void => {
  document.addEventListener('sbc-details-action', async (e) => {
    const detail = getEventDetailRecord(e);
    const rawItem = detail?.['item'];
    if (!isObjectLike(rawItem)) return;

    const targetId = readRecordString(rawItem, 'id');
    const rawKind = readRecordString(rawItem, 'kind');
    const readChapterId = readRecordString(rawItem, 'readChapterId');
    const action = readRecordString(detail, 'action');

    if (action === 'play' && (isReadableCatalogKind(rawKind) || readChapterId)) {
      opts.router.navigate(`/reader/${encodeURIComponent(readChapterId || targetId || '')}`);
      return;
    }

    const colItems: unknown = Reflect.get(rawItem, 'collectionItems');
    const firstCol = Array.isArray(colItems) && isObjectLike(colItems[0]) ? readRecordString(colItems[0], 'id') : undefined;
    const match = opts.getActiveItems().find((entry) => entry.id === targetId || (firstCol && entry.id === firstCol));
    if (!match) return;

    if (action === 'play') await opts.playItem(match, 'details');
    else if (action === 'watchlist') await opts.toggleWatchlist(match, 'details');
    else if (action === 'download') await opts.downloadItem(match, 'details');
  });
};
