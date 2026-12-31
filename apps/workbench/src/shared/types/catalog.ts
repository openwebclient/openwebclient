import type {
  MediaChapter,
  ReaderFormat,
  ReaderPageDescriptor,
  ReadingDirection,
  SkipSegment,
} from '@openwebclient/data-types/media';

/** Cross-layer catalog item contract consumed by workbench routes, features, and shared selectors. */
export interface WorkbenchSampleItem {
  id: string;
  title: string;
  kind: string;
  category: 'anime' | 'combat' | 'scifi' | 'noir' | 'documentary' | 'music' | 'sports' | 'live' | 'comics';
  rating: string;
  year: number;
  durationSec: number;
  durationLabel: string;
  isLive?: boolean;
  hasEmbeddedSubtitles?: boolean;
  streamUrl: string;
  streamFormat: 'dash' | 'hls' | 'direct';
  posterUrl?: string;
  backdropUrl?: string;
  previewUrl?: string;
  progressPct?: number;
  synopsis: string;
  skipSegments?: SkipSegment[];
  readingDirection?: ReadingDirection;
  license?: string;
  attribution?: string;
  seriesId?: string;
  parentId?: string;
  seriesName?: string;
  seasonId?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  chapterNumber?: number;
  format?: ReaderFormat;
  imageUrl?: string;
  pages?: ReaderPageDescriptor[];
  chapters?: MediaChapter[];
  [key: string]: unknown;
}
