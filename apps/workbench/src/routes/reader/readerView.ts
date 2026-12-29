import {
  resolveChaptersForSeries,
  resolveReadableCatalogItem,
  resolveSeriesForItem,
} from '@openwebclient/app-kit/catalog';
import { COMIC_CATALOG_ITEMS } from '@openwebclient/backend-mock';
import { getEventDetailRecord, readRecordNumber, readRecordString } from '@openwebclient/ui-kit/dom-utils';
import { resolveWorkbenchCatalogPool } from '../../features/catalog/index.ts';
import type { WorkbenchViewRenderContext } from '../../shared/index.ts';

const boundReaders = new WeakSet<object>();

const parsePageQueryIndex = (): number => {
  if (typeof window === 'undefined') return 0;
  const raw = new URLSearchParams(window.location.search).get('page');
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) - 1 : 0;
};

/** Hydrates `<sbc-book-reader>` for `/reader` and `/reader/:id` with deep-link & chapter navigation. */
export const renderReaderView = (ctx: WorkbenchViewRenderContext): void => {
  const readerEl = ctx.els.bookReaderEl;
  if (!readerEl) return;

  const pool = resolveWorkbenchCatalogPool(ctx.activeItems);
  const routeId =
    ctx.params['id'] ??
    (ctx.route.startsWith('/reader/') ? decodeURIComponent(ctx.route.slice('/reader/'.length).split('?')[0] ?? '') : '') ??
    ctx.activeComicId;
  const fallbackId = COMIC_CATALOG_ITEMS.find((c) => c.kind === 'ComicChapter')?.id ?? '';
  const resolved = resolveReadableCatalogItem(pool, routeId || fallbackId) ?? resolveReadableCatalogItem(pool, fallbackId);
  if (!resolved) return;

  const series = resolveSeriesForItem(pool, resolved.id);
  const chapters = series ? resolveChaptersForSeries(pool, series) : [];
  const requestedPage = parsePageQueryIndex();
  const maxPage = Math.max(0, (resolved.pages?.length ?? 1) - 1);
  const currentPage = Math.min(maxPage, requestedPage);

  if (!boundReaders.has(readerEl)) {
    boundReaders.add(readerEl);
    readerEl.addEventListener('sbc-reader-chapter', (ev) => {
      const nextId = readRecordString(getEventDetailRecord(ev), 'chapterId');
      if (nextId) ctx.router.navigate(`/reader/${encodeURIComponent(nextId)}`);
    });

    readerEl.addEventListener('sbc-reader-close', (ev) => {
      const seriesId = readRecordString(getEventDetailRecord(ev), 'seriesId');
      ctx.router.navigate(seriesId ? `/details/${encodeURIComponent(seriesId)}` : '/comics');
    });

    readerEl.addEventListener('sbc-reader-progress', (ev) => {
      const detail = getEventDetailRecord(ev);
      const page = readRecordNumber(detail, 'page');
      const chId = readRecordString(detail, 'chapterId');
      if (page !== undefined && chId && typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
        const nextUrl = `/reader/${encodeURIComponent(chId)}?page=${page + 1}`;
        if (window.location.pathname + window.location.search !== nextUrl) {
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
    format: resolved.format ?? 'cbz',
    readingDirection: resolved.readingDirection ?? 'ltr',
    pages: resolved.pages ?? [],
    currentPage: isSameChapter ? (prev.currentPage ?? currentPage) : currentPage,
    fitMode: prev.fitMode ?? 'height',
    hudVisible: prev.hudVisible ?? true,
  };
};
