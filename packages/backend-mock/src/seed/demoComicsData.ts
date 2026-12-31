import {
  buildComicPages,
  CAPTAIN_MARVEL_10_URLS,
  CAPTAIN_MARVEL_39_URLS,
  HOKUSAI_VOL5_URLS,
  HOKUSAI_VOL7_URLS,
  PEPPER_CARROT_EP1_URLS,
  PEPPER_CARROT_EP2_URLS,
  PEPPER_CARROT_EP3_URLS,
  type ComicChapterSpec,
  type ComicSeriesSpec,
} from './demoComicsPages.ts';

export type { ComicChapterSpec, ComicSeriesSpec } from './demoComicsPages.ts';

type ChapInput = readonly [
  id: string,
  title: string,
  chapterNumber: number,
  year: number,
  urls: readonly string[],
  pageLabel: string,
  summary: string,
];

const series = (
  id: string,
  title: string,
  kind: ComicSeriesSpec['kind'],
  readingDirection: ComicSeriesSpec['readingDirection'],
  year: number,
  rating: string,
  license: string,
  attribution: string,
  backdropUrl: string,
  synopsis: string,
  chaps: readonly ChapInput[],
): ComicSeriesSpec => ({
  id,
  title,
  kind,
  readingDirection,
  year,
  rating,
  license,
  attribution,
  coverUrl: chaps[0]?.[4][0] ?? '',
  backdropUrl,
  synopsis,
  chapters: chaps.map(([cid, ctitle, chapterNumber, cyear, urls, pageLabel, summary]): ComicChapterSpec => ({
    id: cid,
    seriesId: id,
    seriesName: title,
    title: ctitle,
    chapterNumber,
    readingDirection,
    year: cyear,
    coverUrl: urls[0] ?? '',
    summary,
    pages: buildComicPages(urls, pageLabel),
  })),
});

/** Verified copyright-safe & public-domain comic/manga series catalog (LTR & RTL). */
export const REAL_COMIC_SERIES_SPECS: ReadonlyArray<ComicSeriesSpec> = Object.freeze([
  series(
    'comic-series-pepper-carrot', 'Pepper&Carrot', 'COMIC', 'ltr', 2014, 'G', 'CC-BY 4.0',
    'David Revoy — CC-BY 4.0 (peppercarrot.com)', PEPPER_CARROT_EP2_URLS[1] ?? '',
    'CC-BY 4.0 fantasy webcomic by David Revoy.',
    [
      ['comic-pepper-carrot-ep01', 'Episode 1: The Potion of Flight', 1, 2014, PEPPER_CARROT_EP1_URLS, 'Ep. 1: The Potion of Flight', 'Pepper brews a levitation potion.'],
      ['comic-pepper-carrot-ep02', 'Episode 2: Rainbow Potions', 2, 2014, PEPPER_CARROT_EP2_URLS, 'Ep. 2: Rainbow Potions', 'Pepper experiments with alchemical mixtures.'],
      ['comic-pepper-carrot-ep03', 'Episode 3: The Secret Ingredients', 3, 2014, PEPPER_CARROT_EP3_URLS, 'Ep. 3: The Secret Ingredients', 'Pepper and Carrot gather rare ingredients.'],
    ],
  ),
  series(
    'comic-series-captain-marvel', 'Captain Marvel Adventures', 'COMIC', 'ltr', 1942, 'NR', 'Public Domain',
    'Fawcett Comics (1942–1944) — Public Domain via Internet Archive', CAPTAIN_MARVEL_39_URLS[0] ?? '',
    'Public-domain Golden Age Fawcett superhero comic.',
    [
      ['comic-captain-marvel-010', 'Issue #10 (1942)', 10, 1942, CAPTAIN_MARVEL_10_URLS, 'Captain Marvel Adventures #10', '1942 Golden Age issue.'],
      ['comic-captain-marvel-039', 'Issue #39 (1944)', 39, 1944, CAPTAIN_MARVEL_39_URLS, 'Captain Marvel Adventures #39', '1944 Golden Age adventure.'],
    ],
  ),
  series(
    'comic-series-hokusai-manga', 'Hokusai Manga (北斎漫画)', 'MANGA', 'rtl', 1814, 'G', 'Public Domain',
    'Katsushika Hokusai (1814–1878, 1912 ed.) — Public Domain via Internet Archive', HOKUSAI_VOL7_URLS[1] ?? '',
    'Right-to-left Edo-period plates by Katsushika Hokusai.',
    [
      ['comic-hokusai-manga-vol05', 'Volume 5: Myth & Architecture', 5, 1912, HOKUSAI_VOL5_URLS, 'Hokusai Manga Vol. 5', 'Temples, shrines, and mythical figures.'],
      ['comic-hokusai-manga-vol07', 'Volume 7: Landscapes & Elements', 7, 1912, HOKUSAI_VOL7_URLS, 'Hokusai Manga Vol. 7', 'Storms, waves, and mountain passes.'],
    ],
  ),
]);
