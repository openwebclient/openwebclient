import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderSharedReaderView } from '../readerView.ts';
import type { SharedBookReaderElementLike, SharedBookReaderState } from '../types.ts';
import type { ReadableCatalogItemLike } from '../../catalog/types.ts';

const ITEMS: ReadonlyArray<ReadableCatalogItemLike> = [
  {
    id: 'series-1',
    title: 'Hokusai Manga',
    kind: 'ComicSeries',
    readingDirection: 'rtl',
    chapters: [
      { id: 'vol-5', title: 'Volume 5', chapterNumber: 5, pages: [{ index: 0, imageUrl: 'https://example.com/5.jpg' }] },
      { id: 'vol-7', title: 'Volume 7', chapterNumber: 7, pages: [{ index: 0, imageUrl: 'https://example.com/7.jpg' }] },
    ],
  },
];

describe('@openwebclient/app-kit/reader readerView', () => {
  it('hydrates reader state from deep-link and handles chapter/close navigation', () => {
    const listeners = new Map<string, (ev: Event) => void>();
    let state: SharedBookReaderState = { title: '', pages: [] };
    const bookReaderEl: SharedBookReaderElementLike = {
      get bookState() { return state; },
      set bookState(val: SharedBookReaderState) { state = val; },
      addEventListener(type: string, fn: (ev: Event) => void) { listeners.set(type, fn); },
    };

    const navigated: string[] = [];
    renderSharedReaderView({
      route: '/reader/vol-5',
      params: { id: 'vol-5' },
      bookReaderEl,
      router: { navigate: (p) => navigated.push(p) },
      items: ITEMS,
    });

    assert.equal(state.chapterId, 'vol-5');
    assert.equal(state.seriesId, 'series-1');
    assert.equal(state.readingDirection, 'rtl');
    assert.equal(state.chapters?.length, 2);

    listeners.get('sbc-reader-chapter')?.(new CustomEvent('sbc-reader-chapter', { detail: { chapterId: 'vol-7' } }));
    listeners.get('sbc-reader-close')?.(new CustomEvent('sbc-reader-close', { detail: { seriesId: 'series-1' } }));
    assert.deepEqual(navigated, ['/reader/vol-7', '/details/series-1']);
  });

  it('preserves existing basePath and pathname when updating ?page=N via history.replaceState', () => {
    const prevWindow = globalThis.window;
    const replacedUrls: string[] = [];
    Reflect.set(globalThis, 'window', {
      location: {
        href: 'https://preview.example.com/pr-42/reader/ep-1',
        pathname: '/pr-42/reader/ep-1',
        search: '',
        hash: '',
      },
      history: {
        state: { idx: 0 },
        replaceState(_state: unknown, _title: string, url: string) {
          replacedUrls.push(url);
        },
      },
    });

    try {
      const listeners = new Map<string, (ev: Event) => void>();
      let state: SharedBookReaderState = { title: '', pages: [] };
      const bookReaderEl: SharedBookReaderElementLike = {
        get bookState() { return state; },
        set bookState(val: SharedBookReaderState) { state = val; },
        addEventListener(type: string, fn: (ev: Event) => void) { listeners.set(type, fn); },
      };

      renderSharedReaderView({
        route: '/reader/vol-5',
        params: { id: 'vol-5' },
        bookReaderEl,
        router: { navigate() {} },
        items: ITEMS,
      });

      listeners.get('sbc-reader-progress')?.(new CustomEvent('sbc-reader-progress', { detail: { page: 1, chapterId: 'ep-1' } }));
      assert.deepEqual(replacedUrls, ['/pr-42/reader/ep-1?page=2']);
    } finally {
      Reflect.set(globalThis, 'window', prevWindow);
    }
  });
});
