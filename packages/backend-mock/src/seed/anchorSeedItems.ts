import type { RawMediaItemInput } from '@openwebclient/backend-contract/contract';
import { ANCHOR_ANIME_AND_MUSIC_ITEMS } from './anchorAnimeAndMusic.ts';
import { ANCHOR_CINEMA_AND_DOCS_ITEMS } from './anchorCinemaAndDocs.ts';

/** Eleven curated open-reference & public-domain anchor catalog entries. */
export const ANCHOR_SEED_ITEMS: ReadonlyArray<RawMediaItemInput> = Object.freeze([
  ...ANCHOR_ANIME_AND_MUSIC_ITEMS,
  ...ANCHOR_CINEMA_AND_DOCS_ITEMS,
]);
