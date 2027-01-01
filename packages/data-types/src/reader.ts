import { createEnumGuard, freezeEnumValues } from './enumGuard.ts';

/** Canonical reading direction modes for comics, manga, and digital books. */
export const READING_DIRECTION = /*#__PURE__*/ Object.freeze({
  LTR: 'ltr',
  RTL: 'rtl',
} as const);

/** Reading direction for comics, manga, and digital books. */
export type ReadingDirection = (typeof READING_DIRECTION)[keyof typeof READING_DIRECTION];

/** Ordered canonical reading direction values. */
export const READING_DIRECTIONS: readonly ReadingDirection[] = freezeEnumValues(READING_DIRECTION);

/** Runtime type guard verifying whether a value is a canonical `ReadingDirection`. */
export const isReadingDirection = createEnumGuard(READING_DIRECTIONS);

/** Canonical digital book or comic archive formats supported by `<sbc-book-reader>`. */
export const READER_FORMAT = /*#__PURE__*/ Object.freeze({
  CBZ: 'cbz',
  CBR: 'cbr',
  PDF: 'pdf',
  EPUB: 'epub',
} as const);

/** Digital book or comic archive format supported by `<sbc-book-reader>`. */
export type ReaderFormat = (typeof READER_FORMAT)[keyof typeof READER_FORMAT];

/** Ordered canonical reader archive formats. */
export const READER_FORMATS: readonly ReaderFormat[] = freezeEnumValues(READER_FORMAT);

/** Runtime type guard verifying whether a value is a canonical `ReaderFormat`. */
export const isReaderFormat = createEnumGuard(READER_FORMATS);

/** Single page descriptor inside a comic chapter or digital book. */
export interface ReaderPageDescriptor {
  index: number;
  chapterTitle?: string;
  imageUrl?: string;
  text?: string;
}

/** Normalized chapter or issue record nested under a comic, manga, or book series. */
export interface MediaChapter {
  id: string;
  title: string;
  chapterNumber?: number;
  readingDirection?: ReadingDirection;
  format?: ReaderFormat;
  imageUrl?: string;
  pages?: ReadonlyArray<ReaderPageDescriptor>;
  [key: string]: unknown;
}
