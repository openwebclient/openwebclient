import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderBookReaderTemplate } from '../bookReaderTemplate.ts';
import {
  DEFAULT_READER_LABELS,
  READER_LABEL_KEY,
  READER_LABEL_KEYS,
  isReaderLabelKey,
  resolveReaderLabel,
} from '../readerLabels.ts';

describe('readerLabels', () => {
  it('validates keys via isReaderLabelKey and provides non-empty defaults for every key', () => {
    assert.ok(READER_LABEL_KEYS.length >= 25);
    for (const key of READER_LABEL_KEYS) {
      assert.equal(isReaderLabelKey(key), true);
      assert.equal(typeof DEFAULT_READER_LABELS[key], 'string');
      assert.ok(DEFAULT_READER_LABELS[key].length > 0);
    }
    assert.equal(isReaderLabelKey('reader.nonExistent'), false);
    assert.equal(isReaderLabelKey(undefined), false);
  });

  it('resolves custom translator overrides with fallback and renders escaped book reader markup', () => {
    const customT = (key: string): string | undefined =>
      key === READER_LABEL_KEY.BACK_TEXT ? 'Retour <Série>' : undefined;

    assert.equal(resolveReaderLabel(READER_LABEL_KEY.BACK_TEXT, customT), 'Retour <Série>');
    assert.equal(resolveReaderLabel(READER_LABEL_KEY.FULLSCREEN_TEXT, customT), 'Fullscreen');

    const html = renderBookReaderTemplate(
      {
        title: 'Test Manga',
        pages: [{ index: 0, imageUrl: 'https://example.com/1.png', chapterTitle: 'Chapter 1' }],
        currentPage: 0,
        readingDirection: 'ltr',
        readingMode: 'single',
        fitMode: 'height',
        zoomPct: 100,
        hudVisible: true,
        chapters: [{ id: 'ch1', title: 'Chapter 1' }, { id: 'ch2', title: 'Chapter 2' }],
        chapterId: 'ch1',
      },
      customT,
    );
    assert.ok(html.includes('&larr; Retour &lt;Série&gt;'));
    assert.ok(html.includes('Fullscreen'));
    assert.ok(html.includes('Next Chapter &rarr;'));
  });
});
