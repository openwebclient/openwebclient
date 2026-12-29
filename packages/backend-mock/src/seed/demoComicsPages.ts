import type { ReaderPageDescriptor, ReadingDirection } from '@openwebclient/data-types/media';

/** Real copyright-safe/public-domain comic or manga chapter specification. */
export interface ComicChapterSpec {
  readonly id: string;
  readonly seriesId: string;
  readonly seriesName: string;
  readonly title: string;
  readonly chapterNumber: number;
  readonly readingDirection: ReadingDirection;
  readonly year: number;
  readonly coverUrl: string;
  readonly summary: string;
  readonly pages: ReadonlyArray<ReaderPageDescriptor>;
}

/** Real copyright-safe/public-domain comic or manga series specification. */
export interface ComicSeriesSpec {
  readonly id: string;
  readonly title: string;
  readonly kind: 'MANGA' | 'COMIC';
  readonly readingDirection: ReadingDirection;
  readonly year: number;
  readonly rating: string;
  readonly license: string;
  readonly attribution: string;
  readonly coverUrl: string;
  readonly backdropUrl: string;
  readonly synopsis: string;
  readonly chapters: ReadonlyArray<ComicChapterSpec>;
}

const pepperCarrotPage = (epDir: string, epCode: string, pageNum: number): string =>
  `https://www.peppercarrot.com/0_sources/${epDir}/low-res/en_Pepper-and-Carrot_by-David-Revoy_${epCode}P${String(pageNum).padStart(2, '0')}.jpg`;

const iaIiifPage = (identifier: string, pageCode: string): string =>
  `https://iiif.archive.org/image/iiif/2/${identifier}%2f${identifier}_jp2.zip%2f${identifier}_jp2%2f${identifier}_${pageCode}.jp2/full/800,/0/default.jpg`;

/** Builds frozen `ReaderPageDescriptor` entries from verified image URLs. */
export const buildComicPages = (
  urls: ReadonlyArray<string>,
  chapterTitle: string,
): ReadonlyArray<ReaderPageDescriptor> =>
  Object.freeze(
    urls.map((imageUrl, index) =>
      Object.freeze({
        index,
        chapterTitle: `${chapterTitle} · Page ${index + 1}`,
        imageUrl,
        text: `${chapterTitle} — Page ${index + 1}`,
      }),
    ),
  );

export const PEPPER_CARROT_EP1_URLS = [0, 1, 2, 3, 4].map((n) => pepperCarrotPage('ep01_Potion-of-Flight', 'E01', n));
export const PEPPER_CARROT_EP2_URLS = [0, 1, 2, 3, 4, 5, 6].map((n) => pepperCarrotPage('ep02_Rainbow-potions', 'E02', n));
export const PEPPER_CARROT_EP3_URLS = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => pepperCarrotPage('ep03_The-secret-ingredients', 'E03', n));

export const CAPTAIN_MARVEL_10_URLS = ['0000', '0001', '0002', '0003', '0004', '0005', '0006'].map((p) =>
  iaIiifPage('Captain_Marvel_Adventures_010', p),
);

export const CAPTAIN_MARVEL_39_URLS = ['0000', '0001', '0002', '0003', '0004', '0005', '0006'].map((p) =>
  iaIiifPage('Captain_Marvel_Adventures_039', p),
);

export const HOKUSAI_VOL5_URLS = ['0000', '0005', '0006', '0007', '0008', '0009', '0010'].map((p) =>
  iaIiifPage('hokusaimanga05kats', p),
);

export const HOKUSAI_VOL7_URLS = ['0000', '0005', '0006', '0007', '0008', '0009', '0010'].map((p) =>
  iaIiifPage('hokusaimanga07kats', p),
);
