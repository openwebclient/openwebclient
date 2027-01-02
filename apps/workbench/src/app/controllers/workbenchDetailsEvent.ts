import type { ClientRouter } from '@build-once-spa/client-router';
import { isReadableCatalogKind, normalizeStreamFormat } from '@openwebclient/app-kit/catalog';
import { getEventDetailRecord, isObjectLike, readRecordNumber, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import type { DownloadItemSource, PlayItemSource, WatchlistActionSource, WorkbenchSampleItem } from '../../shared/index.ts';

const resolveFeaturedEpisodeItem = (
  rawItem: object,
  base: WorkbenchSampleItem,
  activeItems: ReadonlyArray<WorkbenchSampleItem>,
): WorkbenchSampleItem | null => {
  const ep: unknown = Reflect.get(rawItem, 'featuredEpisode');
  if (!isObjectLike(ep)) return null;
  const epId = readRecordString(ep, 'id');
  if (!epId) return null;

  const existing = activeItems.find((entry) => entry.id === epId);
  if (existing) return existing;

  const epUrl = readRecordString(ep, 'streamUrl');
  const epTitle = readRecordString(ep, 'title') || epId;
  return {
    ...base,
    id: epId,
    seriesId: base.seriesId || base.id,
    seriesName: base.title,
    title: `${base.title} — ${epTitle}`,
    streamUrl: epUrl || base.streamUrl,
    streamFormat: normalizeStreamFormat(Reflect.get(ep, 'streamFormat') || base.streamFormat),
    durationSec: readRecordNumber(ep, 'durationSec') ?? base.durationSec,
  };
};

/** Binds `sbc-details-action` on `document` and returns a disposer. */
export const bindDetailsActionEvent = (opts: {
  router: ClientRouter;
  renderState: () => void;
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  playItem: (item: WorkbenchSampleItem, source?: PlayItemSource) => Promise<void>;
  toggleWatchlist: (item: WorkbenchSampleItem, source: WatchlistActionSource) => Promise<void>;
  downloadItem: (item: WorkbenchSampleItem, source?: DownloadItemSource) => Promise<void>;
}): (() => void) => {
  const onDetailsAction: EventListener = async (e) => {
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
    const activeItems = opts.getActiveItems();
    const match = activeItems.find((entry) => entry.id === targetId || (firstCol && entry.id === firstCol));
    if (!match) return;

    if (action === 'play') {
      const epTarget = resolveFeaturedEpisodeItem(rawItem, match, activeItems);
      await opts.playItem(epTarget ?? match, 'details');
    }
    else if (action === 'watchlist') await opts.toggleWatchlist(match, 'details');
    else if (action === 'download') await opts.downloadItem(match, 'details');
  };

  document.addEventListener('sbc-details-action', onDetailsAction);
  return () => {
    document.removeEventListener('sbc-details-action', onDetailsAction);
  };
};
