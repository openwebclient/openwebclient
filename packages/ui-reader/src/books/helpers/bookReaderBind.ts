import { emitComponentEvent, readElementValue } from '@openwebclient/ui-kit/dom-utils';
import {
  BOOK_READER_ACTION,
  BOOK_READER_ATTR,
  BOOK_READER_DIRECTION,
  BOOK_READER_EVENT,
  BOOK_READER_FIT_MODE,
  BOOK_READER_MODE,
  BOOK_READER_ZONE,
} from './bookReaderEnums.ts';
import { resolveZoneStepPage, type BookReaderState } from './bookReaderHelpers.ts';

/** Callbacks invoked by `<sbc-book-reader>` shadow DOM controls. */
export interface BookReaderBindActions {
  readonly navigate: (nextPage: number, focusSelector?: string) => void;
  readonly emitChapter: (chapterId: string | undefined) => void;
  readonly updateState: (next: BookReaderState, focusSelector?: string) => void;
}

/** Binds click, scrubber, chapter-select, and zone listeners inside `<sbc-book-reader>`. */
export const bindBookReaderShadowEvents = (
  host: HTMLElement,
  root: ShadowRoot,
  st: BookReaderState,
  actions: BookReaderBindActions,
): void => {
  const total = Math.max(1, st.pages.length);
  const pageIdx = Math.max(0, Math.min(total - 1, st.currentPage ?? 0));
  const zoom = Math.max(50, Math.min(250, st.zoomPct ?? 100));
  const dir = st.readingDirection === BOOK_READER_DIRECTION.RTL ? BOOK_READER_DIRECTION.RTL : BOOK_READER_DIRECTION.LTR;

  const mode = st.readingMode ?? BOOK_READER_MODE.SINGLE;
  const fitMode = st.fitMode ?? BOOK_READER_FIT_MODE.HEIGHT;
  const chapters = st.chapters ?? [];
  const currentChIdx = st.chapterId ? chapters.findIndex((c) => c.id === st.chapterId) : -1;

  root.querySelector(`input[${BOOK_READER_ATTR.ACTION}="${BOOK_READER_ACTION.SCRUBBER}"]`)?.addEventListener('input', (ev) => {
    const val = Number(readElementValue(ev.target));
    if (Number.isFinite(val)) actions.navigate(val, `input[${BOOK_READER_ATTR.ACTION}="${BOOK_READER_ACTION.SCRUBBER}"]`);
  });

  root.querySelector(`select[${BOOK_READER_ATTR.ACTION}="${BOOK_READER_ACTION.CHAPTER}"]`)?.addEventListener('change', (ev) => {
    actions.emitChapter(readElementValue(ev.target));
  });

  root.querySelectorAll(`[${BOOK_READER_ATTR.ZONE}]`).forEach((zoneEl) => {
    zoneEl.addEventListener('click', () => {
      const zone = zoneEl.getAttribute(BOOK_READER_ATTR.ZONE);
      if (zone === BOOK_READER_ZONE.LEFT || zone === BOOK_READER_ZONE.RIGHT) {
        actions.navigate(resolveZoneStepPage(zone, st));
      } else if (zone === BOOK_READER_ZONE.CENTER) {
        actions.updateState({ ...st, hudVisible: st.hudVisible === false });
      }
    });
  });

  root.querySelectorAll(`button[${BOOK_READER_ATTR.ACTION}]`).forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.getAttribute(BOOK_READER_ATTR.ACTION);
      if (act === BOOK_READER_ACTION.BACK) {
        emitComponentEvent(host, BOOK_READER_EVENT.CLOSE, { page: pageIdx, seriesId: st.seriesId });
        return;
      }

      if (act === BOOK_READER_ACTION.PREV_CHAPTER && currentChIdx > 0) {
        actions.emitChapter(chapters[currentChIdx - 1]?.id);
        return;
      }

      if ((act === BOOK_READER_ACTION.NEXT_CHAPTER || act === BOOK_READER_ACTION.END_NEXT_CHAPTER) && currentChIdx >= 0 && currentChIdx + 1 < chapters.length) {
        actions.emitChapter(chapters[currentChIdx + 1]?.id);
        return;
      }

      if (act === BOOK_READER_ACTION.FULLSCREEN) {
        if (typeof document !== 'undefined') {
          if (document.fullscreenElement) void document.exitFullscreen?.();
          else void host.requestFullscreen?.();
        }
        return;
      }

      const focusSel = `button[${BOOK_READER_ATTR.ACTION}="${act}"]`;
      if (act === BOOK_READER_ACTION.MODE) actions.updateState({ ...st, readingMode: mode === BOOK_READER_MODE.SPREAD ? BOOK_READER_MODE.SINGLE : BOOK_READER_MODE.SPREAD }, focusSel);
      else if (act === BOOK_READER_ACTION.DIR) actions.updateState({ ...st, readingDirection: dir === BOOK_READER_DIRECTION.RTL ? BOOK_READER_DIRECTION.LTR : BOOK_READER_DIRECTION.RTL }, focusSel);
      else if (act === BOOK_READER_ACTION.FIT) actions.updateState({ ...st, fitMode: fitMode === BOOK_READER_FIT_MODE.HEIGHT ? BOOK_READER_FIT_MODE.WIDTH : BOOK_READER_FIT_MODE.HEIGHT }, focusSel);
      else if (act === BOOK_READER_ACTION.ZOOM_IN) actions.updateState({ ...st, fitMode: BOOK_READER_FIT_MODE.CUSTOM, zoomPct: Math.min(250, zoom + 15) }, focusSel);
      else if (act === BOOK_READER_ACTION.ZOOM_OUT) actions.updateState({ ...st, fitMode: BOOK_READER_FIT_MODE.CUSTOM, zoomPct: Math.max(50, zoom - 15) }, focusSel);
    });
  });
};
