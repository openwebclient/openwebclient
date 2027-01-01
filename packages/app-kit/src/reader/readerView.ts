import { getEventDetailRecord, readRecordNumber, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import {
  resolveChaptersForSeries,
  resolveReadableCatalogItem,
  resolveSeriesForItem,
} from '../catalog/resolveReadableItem.ts';
import { parseReaderPageNumber } from '../routing/deepLink.ts';
import { READER_DEFAULTS } from './readerDefaults.ts';
import type { SharedReaderViewContext } from './types.ts';

const boundReaders = new WeakSet<object>();

const parsePageQueryIndex = (route: string): number => {
  const fromRoute = parseReaderPageNumber(route);
  if (fromRoute !== null) return fromRoute - 1;
  if (typeof window === 'undefined') return 0;
  const fromWindow = parseReaderPageNumber(window.location.search);
  return fromWindow !== null ? fromWindow - 1 : 0;
};

/** Hydrates `<sbc-book-reader>` for `/reader` and `/reader/:id` with deep-link & chapter navigation. */
export const renderSharedReaderView = (ctx: SharedReaderViewContext): void => {
  const readerEl = ctx.bookReaderEl;
  if (!readerEl) return;

  const readerPrefix = ctx.readerPathPrefix ?? READER_DEFAULTS.readerPathPrefix;
  const detailsPrefix = ctx.detailsPathPrefix ?? READER_DEFAULTS.detailsPathPrefix;
  const comicsPath = ctx.comicsPath ?? READER_DEFAULTS.comicsPath;

  const rawRouteId = ctx.route.startsWith(readerPrefix)
    ? decodeURIComponent(ctx.route.slice(readerPrefix.length).split('?')[0] ?? '')
    : '';
  const routeId = ctx.params['id'] ?? (rawRouteId || ctx.activeComicId || '');
  const fallbackId = ctx.fallbackChapterId ?? '';
  const resolved = resolveReadableCatalogItem(ctx.items, routeId || fallbackId)
    ?? (fallbackId ? resolveReadableCatalogItem(ctx.items, fallbackId) : null);
  if (!resolved) return;

  const series = resolveSeriesForItem(ctx.items, resolved.id);
  const chapters = series ? resolveChaptersForSeries(ctx.items, series) : [];
  const requestedPage = parsePageQueryIndex(ctx.route);
  const maxPage = Math.max(0, (resolved.pages?.length ?? 1) - 1);
  const currentPage = Math.min(maxPage, requestedPage);

  if (!boundReaders.has(readerEl)) {
    boundReaders.add(readerEl);
    readerEl.addEventListener('sbc-reader-chapter', (ev) => {
      const nextId = readRecordString(getEventDetailRecord(ev), 'chapterId');
      if (nextId) ctx.router.navigate(`${readerPrefix}${encodeURIComponent(nextId)}`);
    });

    readerEl.addEventListener('sbc-reader-close', (ev) => {
      const seriesId = readRecordString(getEventDetailRecord(ev), 'seriesId');
      ctx.router.navigate(seriesId ? `${detailsPrefix}${encodeURIComponent(seriesId)}` : comicsPath);
    });

    readerEl.addEventListener('sbc-reader-progress', (ev) => {
      const detail = getEventDetailRecord(ev);
      const page = readRecordNumber(detail, 'page');
      const chId = readRecordString(detail, 'chapterId');

      if (page !== undefined && chId && typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
        const currentHref = window.location.href || `${window.location.pathname}${window.location.search}`;
        const url = new URL(currentHref, 'http://localhost');
        url.searchParams.set('page', String(page + 1));

        const nextUrl = `${url.pathname}${url.search}${url.hash}`;
        if (`${window.location.pathname}${window.location.search}${window.location.hash ?? ''}` !== nextUrl) {
          window.history.replaceState(window.history.state, '', nextUrl);
        }
      }
    });
  }

  const prev = readerEl.bookState;
  const isSameChapter = prev.chapterId === resolved.id && prev.pages.length === (resolved.pages?.length ?? 0);
  if (isSameChapter && prev.currentPage === currentPage) return;

  readerEl.bookState = {
    title: resolved.title,
    ...(series ? { seriesId: series.id, seriesTitle: series.title } : {}),
    chapterId: resolved.id,
    chapterTitle: resolved.title,
    chapters: chapters.map((ch) => ({
      id: ch.id,
      title: ch.title,
      ...(ch.chapterNumber !== undefined ? { chapterNumber: ch.chapterNumber } : {}),
    })),
    ...(resolved.attribution ? { attribution: resolved.attribution } : {}),
    format: resolved.format ?? READER_DEFAULTS.format,
    readingDirection: resolved.readingDirection ?? READER_DEFAULTS.readingDirection,
    pages: resolved.pages ?? [],
    currentPage: isSameChapter ? (prev.currentPage ?? currentPage) : currentPage,
    fitMode: prev.fitMode ?? READER_DEFAULTS.fitMode,
    hudVisible: prev.hudVisible ?? READER_DEFAULTS.hudVisible,
  };
};
