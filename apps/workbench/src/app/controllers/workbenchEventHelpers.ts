import type { ClientRouter } from '@build-once-spa/client-router';
import { isReadableCatalogKind, normalizeStreamFormat } from '@openwebclient/app-kit/catalog';
import { getEventDetailRecord, isObjectLike, readRecordNumber, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import { SBC_EVENTS } from '@openwebclient/ui-tokens/events';
import { isWorkbenchSampleItem, readClosestDataAttr, type PlayItemSource, type WorkbenchSampleItem } from '../../shared/index.ts';
import { WORKBENCH_DATASET_KEY, WORKBENCH_DOM_EVENT, WORKBENCH_EVENT_SELECTOR } from './workbenchEventConstants.ts';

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
  const onCategory = (e: Event): void => { const cat = readClosestDataAttr(e.target, WORKBENCH_EVENT_SELECTOR.CATEGORY_BUTTON, WORKBENCH_DATASET_KEY.CATEGORY); if (cat) opts.onSelectCategory(cat); };
  const onScale = (e: Event): void => { const n = Number(readClosestDataAttr(e.target, WORKBENCH_EVENT_SELECTOR.SCALE_BUTTON, WORKBENCH_DATASET_KEY.SCALE)); if (Number.isFinite(n) && n >= 0) opts.onSelectScale?.(n); };
  const onComic = (e: Event): void => {
    const nav = readClosestDataAttr(e.target, WORKBENCH_EVENT_SELECTOR.NAV_PATH, WORKBENCH_DATASET_KEY.NAV_PATH);
    if (nav) { e.preventDefault?.(); opts.router.navigate(nav); return; }
    const comic = readClosestDataAttr(e.target, WORKBENCH_EVENT_SELECTOR.COMIC_BUTTON, WORKBENCH_DATASET_KEY.COMIC);
    if (comic) opts.onSelectComic(comic);
  };

  if (opts.browseFilters) {
    opts.browseFilters.addEventListener(WORKBENCH_DOM_EVENT.CLICK, onCategory);
    disposers.push(() => opts.browseFilters?.removeEventListener(WORKBENCH_DOM_EVENT.CLICK, onCategory));
  }
  if (opts.browseScale) {
    opts.browseScale.addEventListener(WORKBENCH_DOM_EVENT.CLICK, onScale);
    disposers.push(() => opts.browseScale?.removeEventListener(WORKBENCH_DOM_EVENT.CLICK, onScale));
  }
  if (opts.comicPicker) {
    opts.comicPicker.addEventListener(WORKBENCH_DOM_EVENT.CLICK, onComic);
    disposers.push(() => opts.comicPicker?.removeEventListener(WORKBENCH_DOM_EVENT.CLICK, onComic));
  }

  if (!opts.browseFilters || !opts.browseScale || !opts.comicPicker) {
    const onDocumentClick = (e: Event): void => {
      const el = e.target instanceof Element ? e.target : null;
      if (!el) return;
      if (!opts.browseFilters && el.closest(WORKBENCH_EVENT_SELECTOR.BROWSE_FILTERS)) onCategory(e);
      if (!opts.browseScale && el.closest(WORKBENCH_EVENT_SELECTOR.BROWSE_SCALE)) onScale(e);
      if (!opts.comicPicker && el.closest(WORKBENCH_EVENT_SELECTOR.COMIC_PICKER)) onComic(e);
    };
    document.addEventListener(WORKBENCH_DOM_EVENT.CLICK, onDocumentClick);
    disposers.push(() => document.removeEventListener(WORKBENCH_DOM_EVENT.CLICK, onDocumentClick));
  }

  const onPageShow = (): void => { opts.router.resolveCurrent(); };
  window.addEventListener(WORKBENCH_DOM_EVENT.KEYDOWN, opts.onKeyDown);
  window.addEventListener(WORKBENCH_DOM_EVENT.PAGESHOW, onPageShow);
  disposers.push(() => {
    window.removeEventListener(WORKBENCH_DOM_EVENT.KEYDOWN, opts.onKeyDown);
    window.removeEventListener(WORKBENCH_DOM_EVENT.PAGESHOW, onPageShow);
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

  document.addEventListener(SBC_EVENTS.SELECT_EPISODE, onSelectEpisode);
  document.addEventListener(SBC_EVENTS.LIVETV_ACTION, onLiveTvAction);
  return () => {
    document.removeEventListener(SBC_EVENTS.SELECT_EPISODE, onSelectEpisode);
    document.removeEventListener(SBC_EVENTS.LIVETV_ACTION, onLiveTvAction);
  };
};
