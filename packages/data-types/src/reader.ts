/** Reading direction for comics, manga, and digital books. */
export type ReadingDirection = 'ltr' | 'rtl';

/** Digital book or comic archive format supported by `<sbc-book-reader>`. */
export type ReaderFormat = 'cbz' | 'cbr' | 'pdf' | 'epub';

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
