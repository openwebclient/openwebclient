import { emitComponentEvent, readElementValue } from '@openwebclient/ui-kit/dom-utils';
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
  const dir = st.readingDirection === 'rtl' ? 'rtl' : 'ltr';

  const mode = st.readingMode ?? 'single';
  const fitMode = st.fitMode ?? 'height';
  const chapters = st.chapters ?? [];
  const currentChIdx = st.chapterId ? chapters.findIndex((c) => c.id === st.chapterId) : -1;

  root.querySelector('input[data-action="scrubber"]')?.addEventListener('input', (ev) => {
    const val = Number(readElementValue(ev.target));
    if (Number.isFinite(val)) actions.navigate(val, 'input[data-action="scrubber"]');
  });

  root.querySelector('select[data-action="chapter"]')?.addEventListener('change', (ev) => {
    actions.emitChapter(readElementValue(ev.target));
  });

  root.querySelectorAll('[data-zone]').forEach((zoneEl) => {
    zoneEl.addEventListener('click', () => {
      const zone = zoneEl.getAttribute('data-zone');
      if (zone === 'left' || zone === 'right') {
        actions.navigate(resolveZoneStepPage(zone, st));
      } else if (zone === 'center') {
        actions.updateState({ ...st, hudVisible: st.hudVisible === false });
      }
    });
  });

  root.querySelectorAll('button[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.getAttribute('data-action');
      if (act === 'back') {
        emitComponentEvent(host, 'sbc-reader-close', { page: pageIdx, seriesId: st.seriesId });
        return;
      }

      if (act === 'prev-chapter' && currentChIdx > 0) {
        actions.emitChapter(chapters[currentChIdx - 1]?.id);
        return;
      }

      if ((act === 'next-chapter' || act === 'end-next-chapter') && currentChIdx >= 0 && currentChIdx + 1 < chapters.length) {
        actions.emitChapter(chapters[currentChIdx + 1]?.id);
        return;
      }

      if (act === 'fullscreen') {
        if (typeof document !== 'undefined') {
          if (document.fullscreenElement) void document.exitFullscreen?.();
          else void host.requestFullscreen?.();
        }
        return;
      }

      const focusSel = `button[data-action="${act}"]`;
      if (act === 'mode') actions.updateState({ ...st, readingMode: mode === 'spread' ? 'single' : 'spread' }, focusSel);
      else if (act === 'dir') actions.updateState({ ...st, readingDirection: dir === 'rtl' ? 'ltr' : 'rtl' }, focusSel);
      else if (act === 'fit') actions.updateState({ ...st, fitMode: fitMode === 'height' ? 'width' : 'height' }, focusSel);
      else if (act === 'zoom-in') actions.updateState({ ...st, fitMode: 'custom', zoomPct: Math.min(250, zoom + 15) }, focusSel);
      else if (act === 'zoom-out') actions.updateState({ ...st, fitMode: 'custom', zoomPct: Math.max(50, zoom - 15) }, focusSel);
    });
  });
};
