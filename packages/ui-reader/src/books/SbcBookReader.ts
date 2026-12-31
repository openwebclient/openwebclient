import { decodeBookArchive, type DecodeBookArchiveOptions } from '@openwebclient/media-parsers';
import { BaseElement, emitComponentEvent, ensureShadowRoot } from '@openwebclient/ui-kit/dom-utils';
import { bindBookReaderShadowEvents } from './helpers/bookReaderBind.ts';
import {
  BOOK_READER_DIRECTION,
  BOOK_READER_EVENT,
  BOOK_READER_FIT_MODE,
  BOOK_READER_MODE,
} from './helpers/bookReaderEnums.ts';
import { handleBookReaderKeyDown, restoreBookReaderFocus } from './helpers/bookReaderEvents.ts';
import type { BookReaderState } from './helpers/bookReaderHelpers.ts';
import { renderBookReaderTemplate } from './helpers/bookReaderTemplate.ts';

export type { BookReaderChapterOption, BookReaderFitMode, BookReaderPage, BookReaderState } from './helpers/bookReaderHelpers.ts';

export class SbcBookReader extends BaseElement {
  private _state: BookReaderState = {
    title: 'Document', pages: [], currentPage: 0, zoomPct: 100, readingMode: BOOK_READER_MODE.SINGLE, readingDirection: BOOK_READER_DIRECTION.LTR, fitMode: BOOK_READER_FIT_MODE.HEIGHT, hudVisible: true,
  };
  private _revokeArchive: (() => void) | null = null;
  private _pendingFocusSelector: string | null = null;
  private _onKeyDown: ((e: Event) => void) | null = null;

  set bookState(val: BookReaderState | null | undefined) {
    this._state = val
      ? { currentPage: 0, zoomPct: 100, readingMode: BOOK_READER_MODE.SINGLE, readingDirection: BOOK_READER_DIRECTION.LTR, fitMode: BOOK_READER_FIT_MODE.HEIGHT, hudVisible: true, ...val }
      : { title: 'Document', pages: [], currentPage: 0, readingDirection: BOOK_READER_DIRECTION.LTR, fitMode: BOOK_READER_FIT_MODE.HEIGHT, hudVisible: true };
    this.render();
  }
  get bookState(): BookReaderState { return this._state; }

  async loadArchive(input: Uint8Array | ArrayBuffer, options?: DecodeBookArchiveOptions): Promise<BookReaderState> {
    this._revokeArchive?.();
    this._revokeArchive = null;
    const decoded = await decodeBookArchive(input, options);
    this._revokeArchive = decoded.revoke;
    this.bookState = decoded.state;

    emitComponentEvent(this, BOOK_READER_EVENT.LOADED, {
      title: decoded.state.title, format: decoded.state.format, totalPages: decoded.state.pages.length,
    });
    return this._state;
  }

  connectedCallback(): void {
    if (!this._onKeyDown) {
      this._onKeyDown = (e: Event) => handleBookReaderKeyDown(this, this.shadowRoot, e, this._state, {
        navigate: (nextPage, focusSelector) => this._navigate(nextPage, focusSelector),
        setZoom: (zoomPct, focusSelector) => {
          this._pendingFocusSelector = focusSelector ?? null;
          this._state = { ...this._state, fitMode: BOOK_READER_FIT_MODE.CUSTOM, zoomPct };
          this.render();
        },
      });
      this.addEventListener?.('keydown', this._onKeyDown);
      if (typeof document !== 'undefined') document.addEventListener('keydown', this._onKeyDown, true);
    }
    this.render();
  }

  override disconnectedCallback(): void {
    if (this._onKeyDown) {
      this.removeEventListener?.('keydown', this._onKeyDown);
      if (typeof document !== 'undefined') document.removeEventListener('keydown', this._onKeyDown, true);
      this._onKeyDown = null;
    }
    this._revokeArchive?.();
    this._revokeArchive = null;
    super.disconnectedCallback();
  }

  private _navigate(nextPage: number, focusSelector?: string): void {
    const total = Math.max(1, this._state.pages.length);
    const clamped = Math.max(0, Math.min(total - 1, nextPage));
    this._pendingFocusSelector = focusSelector ?? null;
    this._state = { ...this._state, currentPage: clamped };
    this.render();
    emitComponentEvent(this, BOOK_READER_EVENT.PROGRESS, {
      page: clamped,
      totalPages: total,
      pct: Math.round(((clamped + 1) / total) * 100),
      chapterId: this._state.chapterId,
    });
  }

  render(): void {
    const root = ensureShadowRoot(this);
    if (!root) return;

    root.innerHTML = renderBookReaderTemplate(this._state);
    bindBookReaderShadowEvents(this, root, this._state, {
      navigate: (nextPage, focusSel) => this._navigate(nextPage, focusSel),
      emitChapter: (chapterId) => {
        if (chapterId) emitComponentEvent(this, BOOK_READER_EVENT.CHAPTER, { chapterId, seriesId: this._state.seriesId });
      },
      updateState: (next, focusSel) => {
        this._pendingFocusSelector = focusSel ?? null;
        this._state = next;
        this.render();
      },
    });

    const pending = this._pendingFocusSelector;
    this._pendingFocusSelector = null;
    restoreBookReaderFocus(root, pending);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sbc-book-reader': SbcBookReader;
  }
}
