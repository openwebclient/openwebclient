import {
  buildSeriesEpisodes as buildAppKitSeriesEpisodes,
  readRawEpisodes as readAppKitRawEpisodes,
  readRawSeasons as readAppKitRawSeasons,
} from '@openwebclient/app-kit/catalog';
import type { ContentEpisodeLike, ContentSeasonLike } from '@openwebclient/ui-catalog';
import type { WorkbenchSampleItem } from './sampleItems.ts';

/** Builds deterministic fallback episodes when a series has no backend episode list. */
export const buildSeriesEpisodes = (item: WorkbenchSampleItem): ContentEpisodeLike[] =>
  buildAppKitSeriesEpisodes(item);

/** Reads valid season descriptors from a sample item's backend payload. */
export const readRawSeasons = (item: WorkbenchSampleItem): ContentSeasonLike[] =>
  readAppKitRawSeasons(item);

/** Reads playable episode descriptors from a sample item's backend payload. */
export const readRawEpisodes = (item: WorkbenchSampleItem): ContentEpisodeLike[] =>
  readAppKitRawEpisodes(item);
