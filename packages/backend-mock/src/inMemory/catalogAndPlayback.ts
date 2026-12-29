import type { InMemoryStore } from './authAndProfiles.ts';
import { createInMemoryCatalog } from './catalog.ts';
import { createInMemoryPlayback } from './playback.ts';

/** Composes the in-memory `catalog` and `playback` backend slices over `InMemoryStore`. */
export const createInMemoryCatalogAndPlayback = (store: InMemoryStore) => {
  return {
    catalog: createInMemoryCatalog(store),
    playback: createInMemoryPlayback(store),
  };
};
