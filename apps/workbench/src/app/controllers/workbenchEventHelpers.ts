import type { ClientRouter } from '@build-once-spa/client-router';
import { isReadableCatalogKind, normalizeStreamFormat } from '@openwebclient/app-kit/catalog';
import { getEventDetailRecord, isObjectLike, readRecordNumber, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import {
  isWorkbenchSampleItem,
  readClosestDataAttr,
  type PlayItemSource,
  type WorkbenchSampleItem,
} from '../../shared/index.ts';

export { normalizeStreamFormat };
export { parsePlayerActionDetail, readClosestDataAttr } from '../../shared/index.ts';

/** Parses and validates an unknown event payload into a `WorkbenchSampleItem`, returning `null` if invalid. */
export const parseSampleItem = (value: unknown): WorkbenchSampleItem | null =>
  isWorkbenchSampleItem(value) ? value : null;

export const bindFilterAndWindowEvents = (opts: {
  browseFilters: HTMLElement | null;
  browseScale?: HTMLElement | null | undefined;
  comicPicker: HTMLElement | null;
  onSelectCategory: (category: string) => void;
  onSelectScale?: ((scale: number) => void) | undefined;
  onSelectComic: (comicId: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  router: ClientRouter;
  renderState: () => void;
}): (() => void) => {
  const disposers: Array<() => void> = [];
  const onCategory = (e: Event): void => { const cat = readClosestDataAttr(e.target, 'button[data-category]', 'category'); if (cat) opts.onSelectCategory(cat); };
  const onScale = (e: Event): void => { const n = Number(readClosestDataAttr(e.target, 'button[data-scale]', 'scale')); if (Number.isFinite(n) && n >= 0) opts.onSelectScale?.(n); };
  const onComic = (e: Event): void => {
    const nav = readClosestDataAttr(e.target, '[data-nav-path]', 'navPath');
    if (nav) { e.preventDefault?.(); opts.router.navigate(nav); return; }
    const comic = readClosestDataAttr(e.target, 'button[data-comic]', 'comic');
    if (comic) opts.onSelectComic(comic);
  };

  if (opts.browseFilters) {
    opts.browseFilters.addEventListener('click', onCategory);
    disposers.push(() => opts.browseFilters?.removeEventListener('click', onCategory));
  }
  if (opts.browseScale) {
    opts.browseScale.addEventListener('click', onScale);
    disposers.push(() => opts.browseScale?.removeEventListener('click', onScale));
  }
  if (opts.comicPicker) {
    opts.comicPicker.addEventListener('click', onComic);
    disposers.push(() => opts.comicPicker?.removeEventListener('click', onComic));
  }

  if (!opts.browseFilters || !opts.browseScale || !opts.comicPicker) {
    const onDocumentClick = (e: Event): void => {
      const el = e.target instanceof Element ? e.target : null;
      if (!el) return;
      if (!opts.browseFilters && el.closest('#browse-filters')) onCategory(e);
      if (!opts.browseScale && el.closest('#browse-scale')) onScale(e);
      if (!opts.comicPicker && el.closest('#comic-picker')) onComic(e);
    };
    document.addEventListener('click', onDocumentClick);
    disposers.push(() => document.removeEventListener('click', onDocumentClick));
  }

  const onPageShow = (): void => { opts.router.resolveCurrent(); };
  window.addEventListener('keydown', opts.onKeyDown);
  window.addEventListener('pageshow', onPageShow);
  disposers.push(() => {
    window.removeEventListener('keydown', opts.onKeyDown);
    window.removeEventListener('pageshow', onPageShow);
  });

  return () => {
    for (const dispose of disposers) dispose();
  };
};

export const bindEpisodeAndLiveEvents = (opts: {
  router?: ClientRouter;
  renderState?: () => void;
  getActiveItems: () => ReadonlyArray<WorkbenchSampleItem>;
  playItem: (item: WorkbenchSampleItem, source?: PlayItemSource) => Promise<void>;
}): (() => void) => {
  const onSelectEpisode: EventListener = async (e) => {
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
    const epUrl = isObjectLike(ep) ? readRecordString(ep, 'streamUrl') : undefined;
    const fallbackTitle = isObjectLike(rawItem) ? readRecordString(rawItem, 'title') : undefined;

    if (isObjectLike(ep) && epId && (match || epUrl)) {
      const base: WorkbenchSampleItem = match ?? {
        id: targetId || epId,
        title: fallbackTitle || 'Series',
        kind: rawKind || 'Series',
        category: 'scifi',
        rating: 'NR',
        year: new Date().getFullYear(),
        durationSec: readRecordNumber(ep, 'durationSec') ?? 0,
        durationLabel: readRecordString(ep, 'durationLabel') || '—',
        streamUrl: epUrl || '',
        streamFormat: normalizeStreamFormat(Reflect.get(ep, 'streamFormat') || 'hls'),
        synopsis: readRecordString(ep, 'synopsis') || 'Streamed live from your connected server.',
      };
      await opts.playItem({
        ...base,
        id: epId,
        seriesId: targetId || base.seriesId || base.id,
        seriesName: base.title,
        title: `${base.title} — ${readRecordString(ep, 'title') || epId}`,
        streamUrl: epUrl || base.streamUrl,
        streamFormat: normalizeStreamFormat(Reflect.get(ep, 'streamFormat') || base.streamFormat),
        durationSec: readRecordNumber(ep, 'durationSec') ?? base.durationSec,
      }, 'details-episode');
      return;
    }
    if (match) await opts.playItem(match, 'details-episode');
  };

  const onLiveTvAction: EventListener = async (e) => {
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
  };

  document.addEventListener('sbc-select-episode', onSelectEpisode);
  document.addEventListener('sbc-livetv-action', onLiveTvAction);
  return () => {
    document.removeEventListener('sbc-select-episode', onSelectEpisode);
    document.removeEventListener('sbc-livetv-action', onLiveTvAction);
  };
};
