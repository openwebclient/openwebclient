export {
  COMIC_CATALOG_ITEMS,
  COMIC_CHAPTER_ITEMS,
  COMIC_SERIES_ITEMS,
  OPEN_COMICS_AND_MANGA_LIBRARY,
  type OpenComicPage,
  type OpenComicVolume,
} from './comicsLibrary.ts';
export { createInMemoryBackendAdapter, type CreateInMemoryBackendOptions } from './inMemory/index.ts';
export {
  ANCHOR_SEED_ARTWORK_SLUGS,
  KNOWN_SEED_ARTWORK_SLUGS,
  buildCinemaArtworkDataUri,
  resolveSeedArtworkFile,
  type CinemaArtworkScene,
} from './seedArtwork.ts';
export { EXPANDED_DEMO_CATALOG, appendLoadTestClones, buildLoadTestCatalog } from './seed/expandedDemoCatalog.ts';
export {
  DEFAULT_EPG,
  DEFAULT_LIVE_CHANNELS,
  DEFAULT_SEED_ITEMS,
  LIVE_IPTV_STREAMS,
  OPEN_REFERENCE_STREAMS,
  OPEN_REFERENCE_STREAM_CATALOG,
  SCIFI_008_SERIES_ITEM,
  buildSampleWebVtt,
  type EpgProgram,
} from './seedData.ts';
export type { ReferenceStreamDescriptor } from './streamCatalog.ts';
